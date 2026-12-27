import Foundation
import MaxKit
import Synchronization

/// Restart inputs select the existing enrollment and identity, never grant a dial.
struct MacNodeMaxIDTarget: Sendable {
    let hostname: String
    let enrollmentID: UUID
    let databaseURL: URL
    let identityStore: any MaxIDNodeIdentityStore
    let auroID: String?
    let discoveryOrigin: URL?

    init(
        hostname: String,
        enrollmentID: UUID,
        databaseURL: URL,
        identityStore: any MaxIDNodeIdentityStore,
        auroID: String? = nil,
        discoveryOrigin: URL? = nil)
    {
        self.hostname = hostname
        self.enrollmentID = enrollmentID
        self.databaseURL = databaseURL
        self.identityStore = identityStore
        self.auroID = auroID
        self.discoveryOrigin = discoveryOrigin
    }

    func restoreV2(in store: MaxIDNodeNativeTrustStore) async throws
        -> (auroID: String, origin: URL, credential: MaxIDV2Credential)?
    {
        guard self.auroID != nil || self.discoveryOrigin != nil else { return nil }
        guard let auroID, let discoveryOrigin else { throw MaxIDNodeEnrollmentError.invalidIdentity }
        let credential = try await MaxIDV2Credential.restore(
            enrollmentID: self.enrollmentID,
            hostname: self.hostname,
            auroID: auroID,
            discoveryOrigin: discoveryOrigin,
            store: store)
        guard credential.isNode else { throw MaxIDNodeEnrollmentError.invalidIdentity }
        return (auroID, discoveryOrigin, credential)
    }

    func matches(_ other: Self) -> Bool {
        self.enrollmentID == other.enrollmentID && self.hostname == other.hostname &&
            self.auroID == other.auroID && self.discoveryOrigin == other.discoveryOrigin
    }
}

/// Synchronous guard shared with SQLite while the coordinator retires a route.
final class MacNodeMaxIDRouteAuthority: Sendable {
    private let current = Mutex(true)

    func revoke() {
        self.current.withLock { $0 = false }
    }

    func check() throws {
        try Task.checkCancellation()
        guard self.current.withLock({ $0 }) else { throw CancellationError() }
    }
}

/// Resources for one node route. The node coordinator owns their lifetime; operator
/// connections never receive this session or the node's identity.
final class MacNodeMaxIDTransport: Sendable {
    let logicalOrigin: URL
    let auroID: String
    let sessionBox: WebSocketSessionBox
    let workerGatewayURL: String
    private let tunnel: MaxIDNodeTunnel
    private let bridge: MacNodeMaxIDBridge
    private let trustStore: MaxIDNodeNativeTrustStore

    private init(
        logicalOrigin: URL,
        auroID: String,
        tunnel: MaxIDNodeTunnel,
        bridge: MacNodeMaxIDBridge,
        trustStore: MaxIDNodeNativeTrustStore)
    {
        self.logicalOrigin = logicalOrigin
        self.auroID = auroID
        self.trustStore = trustStore
        self.tunnel = tunnel
        self.bridge = bridge
        self.workerGatewayURL = bridge.gatewayURL
        self.sessionBox = WebSocketSessionBox(session: MaxIDNodeWebSocketSession(
            tunnel: tunnel, logicalOrigin: logicalOrigin))
    }

    static func prepare(
        selection: MacNodeMaxIDTarget,
        authority: MacNodeMaxIDRouteAuthority,
        onInvalidated: @escaping @Sendable () -> Void,
        onRetired: @escaping @Sendable (MaxIDNodeEnrollmentError) -> Void) async throws
        -> MacNodeMaxIDTransport
    {
        guard let origin = URL(string: "wss://\(selection.hostname)/") else {
            throw MaxIDNodeEnrollmentError.wrongHost
        }
        let store = MaxIDNodeNativeTrustStore(
            databaseURL: selection.databaseURL,
            enrollmentID: selection.enrollmentID,
            assertCurrent: { try authority.check() })
        do {
            let (auroID, tunnel) = try await self.prepareTunnel(
                selection: selection,
                trustStore: store,
                authority: authority,
                onInvalidated: onInvalidated,
                onRetired: onRetired)
            do {
                if selection.auroID != nil { try await tunnel.authenticate() }
                try authority.check()
                let bridge = try await MacNodeMaxIDBridge.start(
                    tunnel: tunnel,
                    logicalOrigin: origin,
                    onUnexpectedStop: onInvalidated)
                do {
                    try authority.check()
                } catch {
                    await bridge.shutdown()
                    throw error
                }
                return MacNodeMaxIDTransport(
                    logicalOrigin: origin,
                    auroID: auroID,
                    tunnel: tunnel,
                    bridge: bridge,
                    trustStore: store)
            } catch {
                await tunnel.shutdown()
                throw error
            }
        } catch {
            await store.close()
            throw error
        }
    }

    private static func prepareTunnel(
        selection: MacNodeMaxIDTarget,
        trustStore: MaxIDNodeNativeTrustStore,
        authority: MacNodeMaxIDRouteAuthority,
        onInvalidated: @escaping @Sendable () -> Void,
        onRetired: @escaping @Sendable (MaxIDNodeEnrollmentError) -> Void) async throws
        -> (String, MaxIDNodeTunnel)
    {
        let hostname = selection.hostname
        if let v2 = try await selection.restoreV2(in: trustStore) {
            try authority.check()
            let endpoint = try await MaxIDNodeNativeEndpoint.bind(
                identity: v2.credential.identity, relayURL: v2.credential.relayURL)
            let discovery = MaxIDDiscoveryAccount(origin: v2.origin)
            return (v2.auroID, self.makeV2Tunnel(
                endpoint: endpoint,
                relayURL: v2.credential.relayURL,
                authority: authority,
                verifiedChannel: {
                    try await v2.credential.resolveNodeChannel(
                        discovery: discovery, assertCurrent: { try authority.check() })
                },
                onRetired: onRetired))
        }
        guard let enrollment = try await trustStore.savedEnrollment(hostname: hostname),
              enrollment.enrollmentID == selection.enrollmentID
        else { throw MaxIDNodeEnrollmentError.notAdmitted }
        let identity = try await MaxIDNodeIdentity.loadOrCreate(store: selection.identityStore)
        let client = MaxIDNodeEnrollmentClient(trustStore: trustStore)
        let target: MaxIDNodeTrustTarget
        do {
            target = try await client.refresh(hostname: hostname, enrollment: enrollment, identity: identity)
        } catch MaxIDNodeEnrollmentError.ownerReset {
            onRetired(.ownerReset)
            throw MaxIDNodeEnrollmentError.ownerReset
        }
        try authority.check()
        let endpoint = try await MaxIDNodeNativeEndpoint.bind(identity: identity, relayURL: target.relayURL)
        let tunnel = self.makeTunnel(
            endpoint: endpoint,
            relayURL: target.relayURL,
            verifiedTarget: {
                let refreshed = try await client.refresh(hostname: hostname, enrollment: enrollment, identity: identity)
                return (refreshed.serverKey, refreshed.relayURL)
            },
            onInvalidated: onInvalidated,
            onOwnerReset: { onRetired(.ownerReset) })
        return (target.state.auroID, tunnel)
    }

    static func makeV2Tunnel(
        endpoint: any MaxIDNodeEndpoint,
        relayURL: URL,
        authority: MacNodeMaxIDRouteAuthority,
        verifiedChannel: @escaping @Sendable () async throws -> MaxIDV2Channel,
        onRetired: @escaping @Sendable (MaxIDNodeEnrollmentError) -> Void) -> MaxIDNodeTunnel
    {
        MaxIDNodeTunnel(
            endpoint: endpoint,
            verifiedChannel: {
                try authority.check()
                do {
                    let channel = try await verifiedChannel()
                    try authority.check()
                    return channel
                } catch let error as MaxIDNodeEnrollmentError {
                    try authority.check()
                    let reason: MaxIDNodeEnrollmentError
                    switch error {
                    case .ownerReset, .notAdmitted:
                        reason = error
                    case .discoveryRejected(403), .discoveryRejected(404), .discoveryRejected(410):
                        reason = .notAdmitted
                    default:
                        throw error
                    }
                    onRetired(reason)
                    throw reason
                } catch is URLError {
                    try authority.check()
                    throw MaxIDNodeEnrollmentError.unavailable
                }
            }, relayURL: relayURL)
    }

    static func makeTunnel(
        endpoint: any MaxIDNodeEndpoint,
        relayURL: URL,
        verifiedTarget: @escaping @Sendable () async throws -> (serverKey: String, relayURL: URL),
        onInvalidated: @escaping @Sendable () -> Void,
        onOwnerReset: @escaping @Sendable () -> Void = {}) -> MaxIDNodeTunnel
    {
        MaxIDNodeTunnel(
            endpoint: endpoint,
            verifiedServerKey: {
                let refreshed: (serverKey: String, relayURL: URL)
                do { refreshed = try await verifiedTarget() } catch {
                    if error as? MaxIDNodeEnrollmentError == .ownerReset { onOwnerReset() }
                    throw error
                }
                // The endpoint and tunnel bind one relay; the coordinator must replace both.
                guard refreshed.relayURL == relayURL else {
                    onInvalidated()
                    throw MaxIDNodeTransportError.closed
                }
                return refreshed.serverKey
            }, relayURL: relayURL)
    }

    func shutdown() async {
        // Release upstream reads before draining the local bridge's accepted handlers.
        await self.tunnel.shutdown()
        await self.bridge.shutdown()
        await self.trustStore.close()
    }
}
