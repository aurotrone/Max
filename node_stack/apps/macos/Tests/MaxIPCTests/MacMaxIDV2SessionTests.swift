import CryptoKit
import Foundation
import Synchronization
import Testing
@testable import Max
@testable import MaxKit

@MainActor
struct MacMaxIDV2SessionTests {
    private let configuration = MacMaxIDConfiguration(
        issuer: URL(string: "https://id.example.test")!,
        clientID: "fixture-client",
        discoveryOrigin: URL(string: "https://discovery.example.test")!)

    @Test(arguments: [Response.rotated, .refused, .invalidGrant, .offline, .refusedDuringOutage])
    func `reconnect renews expired sessions and exposes refused credentials in Settings`(
        response: Response) async throws
    {
        let suite = "ocid-v2-reconnect-\(UUID().uuidString)"
        let defaults = try #require(UserDefaults(suiteName: suite))
        defer { defaults.removePersistentDomain(forName: suite) }
        let saved = MaxIDDiscoverySession(
            token: "ds_old",
            accountID: "test-owner",
            email: nil,
            expiresAt: response == .refused || response == .refusedDuringOutage ? .max : 0,
            refreshToken: response == .refused ? nil : "rt_old")
        let storage = Storage()
        storage.save(saved)
        let initial = try MaxIDV2Auro(Self.listing(), accountID: saved.accountID)
        let listing = try Self.listing(previous: initial.route)
        let next = try MaxIDV2Auro(listing, accountID: saved.accountID)
        let http = HTTP(response: response, listing: listing)
        let store = MacMaxIDDeviceStore(
            defaults: defaults,
            databaseURL: URL(fileURLWithPath: "/unused.sqlite"),
            sessionStorage: storage,
            configuration: self.configuration,
            http: http)
        let device = MacMaxIDDevice(
            hostname: initial.hostname,
            auroID: initial.auroID,
            discoveryOrigin: self.configuration.discoveryOrigin,
            deviceEnrollmentID: UUID(),
            approvedWith: .recoveryV2,
            ownerAccountID: saved.accountID)
        store.save(device)
        let keys = try MaxIDV2Keys()
        let channel = MaxIDV2Channel(
            device: keys.device,
            context: initial.context,
            route: initial.route,
            grantID: "owner-grant",
            scopeDigest: MaxIDNodeIdentity.base64URL(Data(repeating: 4, count: 32)),
            clientKey: keys.peer.peerKey)
        let route = MacMaxIDV2Route(store: store, device: device, channel: channel)
        let rotates = response == .rotated || response == .refusedDuringOutage
        let persist: @Sendable (MaxIDV2Auro) -> Void = { auro in
            #expect(rotates)
            #expect(auro.route.checkpoint == next.route.checkpoint)
        }
        if response == .refusedDuringOutage {
            for _ in 0..<2 {
                let dial = try? await route.resolve(persist: persist)
                #expect(dial?.route.serverKey == initial.route.serverKey)
                #expect(storage.load()?.refreshToken == saved.refreshToken)
                #expect(!store.needsSignIn(device))
            }
            #expect(http.bearers.withLock { $0 } == ["Bearer ds_old"])
            http.offline.withLock { $0 = false }
        }
        if response == .refused {
            await #expect(throws: MaxIDNodeEnrollmentError.discoveryRejected(401)) {
                try await route.resolve(persist: persist)
            }
        } else {
            let dial = try await route.resolve(persist: persist)
            #expect(dial.route.serverKey == (rotates ? next : initial).route.serverKey)
        }
        let ended = response == .refused || response == .invalidGrant
        let presentation = MaxIDSettingsModel.enrolledPresentation(
            device, device: "Mac", needsSignIn: store.needsSignIn(device))
        #expect(presentation == .remoteOwner(auro: device.hostname, needsSignIn: ended))
        if ended { #expect(storage.load() == nil) }
        if response == .offline { #expect(storage.load() == saved) }
        if rotates { #expect(storage.load()?.refreshToken == "rt_new") }
        if response == .refusedDuringOutage {
            #expect(http.bearers.withLock { $0 } == ["Bearer ds_old", "Bearer ds_new"])
        }
    }

    @Test func `sign in again rejects a byte distinct owner before saving and requests a fresh retry`() async throws {
        let suite = "ocid-v2-owner-\(UUID().uuidString)"
        let defaults = try #require(UserDefaults(suiteName: suite))
        defer { defaults.removePersistentDomain(forName: suite) }
        let storage = Storage()
        let store = MacMaxIDDeviceStore(
            defaults: defaults,
            databaseURL: URL(fileURLWithPath: "/unused.sqlite"),
            sessionStorage: storage)
        let owner = MaxIDDiscoverySession(token: "ds_owner", accountID: "\u{e9}", email: nil, expiresAt: .max)
        let other = MaxIDDiscoverySession(token: "ds_other", accountID: "e\u{301}", email: nil, expiresAt: .max)
        store.save(.init(
            hostname: "auro.example.test",
            auroID: "test-auro",
            discoveryOrigin: self.configuration.discoveryOrigin,
            deviceEnrollmentID: UUID(),
            approvedWith: .recoveryV2,
            ownerAccountID: owner.accountID))
        let device = try #require(store.load())
        storage.save(other)
        #expect(store.session(for: device) == nil)
        #expect(store.needsSignIn(device))
        storage.save(nil)
        await #expect(throws: MacMaxIDSignInAgainError.differentAccount(auro: device.hostname)) {
            try await store.signInAgain(authenticate: { fresh in
                #expect(!fresh)
                return other
            }, reconnect: { Issue.record("Wrong account triggered a reconnect") })
        }
        #expect(storage.load() == nil)
        try await store.signInAgain(authenticate: { fresh in
            #expect(fresh)
            return owner
        }, reconnect: {})
        #expect(store.session(for: device) == owner)
        #expect(!store.needsSignIn(device))
    }

    final class Storage: MaxIDSessionStorage {
        private let saved = Mutex<MaxIDDiscoverySession?>(nil)
        func load() -> MaxIDDiscoverySession? {
            self.saved.withLock { $0 }
        }

        func save(_ session: MaxIDDiscoverySession?) {
            self.saved.withLock { $0 = session }
        }
    }

    enum Response: Sendable { case rotated, refused, invalidGrant, offline, refusedDuringOutage }

    private final class HTTP: MaxIDNodeEnrollmentHTTP {
        let response: Response
        let listing: MaxIDCanonicalJSON

        let offline: Mutex<Bool>
        let bearers = Mutex<[String]>([])

        init(response: Response, listing: MaxIDCanonicalJSON) {
            self.response = response
            self.listing = listing
            self.offline = Mutex(response == .offline || response == .refusedDuringOutage)
        }

        func send(_ request: URLRequest) throws -> MaxIDNodeEnrollmentHTTPResponse {
            switch request.url?.path {
            case "/.well-known/openid-configuration":
                if self.offline.withLock({ $0 }) { throw URLError(.notConnectedToInternet) }
                return .init(status: 200, body: MaxIDCanonicalJSON.object([
                    "issuer": .string("https://id.example.test"),
                    "authorization_endpoint": .string("https://id.example.test/login"),
                    "token_endpoint": .string("https://id.example.test/token"),
                ]).encoded)
            case "/token":
                if self.response == .invalidGrant {
                    return .init(status: 400, body: Data(#"{"error":"invalid_grant"}"#.utf8))
                }
                return .init(status: 200, body: Data(#"{"id_token":"fixture","refresh_token":"rt_new"}"#.utf8))
            case "/v1/sessions":
                return .init(status: 200, body: MaxIDCanonicalJSON.object([
                    "session": .string("ds_new"), "account_id": .string("test-owner"),
                    "expires_at": .integer(9_999_999_999),
                ]).encoded)
            case "/v2/account/auros":
                let bearer = request.value(forHTTPHeaderField: "authorization") ?? ""
                self.bearers.withLock { $0.append(bearer) }
                if bearer == "Bearer ds_old" { return .init(status: 401, body: Data()) }
                #expect(bearer == "Bearer ds_new")
                return .init(status: 200, body: MaxIDCanonicalJSON.array([self.listing]).encoded)
            default: throw URLError(.badURL)
            }
        }
    }

    static func listing(previous: MaxIDV2Route? = nil) throws -> MaxIDCanonicalJSON {
        typealias JSON = MaxIDCanonicalJSON
        let url = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
            .appendingPathComponent("../../../../packages/max-id-protocol/fixtures/v2/grant-publication.json")
        guard case let .object(vector) = try JSON.parse(Data(contentsOf: url.standardizedFileURL)),
              case let .string(receipt) = vector["receipt"],
              case let .object(setup) = try JSON.parse(Data(receipt.utf8)),
              let binding = setup["binding"], case let .object(checkpoint) = vector["checkpoint"],
              let digest = checkpoint["bindingDigest"] else { throw MaxIDNodeEnrollmentError.malformed }
        let gateway = try MLDSA87.PrivateKey(seedRepresentation: Data(repeating: 1, count: 32), publicKey: nil)
        let server = JSON.string("iroh:" + String(repeating: previous == nil ? "ab" : "cd", count: 32))
        var route: [String: JSON] = [
            "v": .integer(2), "kind": .string("discovery-route"), "profile": .string("ML-DSA-87"),
            "serverKey": server, "bindingDigest": digest, "revision": .integer(previous == nil ? 0 : 1),
            "predecessorDigest": previous.map { .string($0.routeDigest) } ?? .null,
        ]
        let message = Data("max/discovery-route/v2\0".utf8) + JSON.object(route).encoded
        let hash = MaxIDNodeIdentity.base64URL(Data(SHA256.hash(data: message)))
        route["signature"] = try .string(MaxIDNodeIdentity.base64URL(gateway.signature(for: message)))
        return .object([
            "current": .object([
                "binding": binding, "bindingDigest": digest, "checkpoint": .object(checkpoint),
                "route": .object([
                    "bindingDigest": digest, "routeDigest": .string(hash),
                    "revision": .integer(previous == nil ? 0 : 1),
                ]),
            ]),
            "routeText": .string(JSON.object(route).canonical), "serverKey": server,
        ])
    }
}
