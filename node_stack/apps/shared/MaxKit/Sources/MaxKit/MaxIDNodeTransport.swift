import Foundation

public protocol MaxIDNodeEndpoint: Sendable {
    func connect(serverKey: String, relayURL: URL, alpn: Data) async throws -> any MaxIDNodeConnection
    func relayStatus() async -> [MaxIDNodeRelayStatus]
    func shutdown() async
}

public struct MaxIDNodeRelayStatus: Sendable, Equatable {
    // periphery:ignore - Used only by the opt-in native iroh build (MAX_IROH_NATIVE), which the Periphery scans do not compile.
    public let connected: Bool
    public let admissionDenied: Bool

    // periphery:ignore - Used only by the opt-in native iroh build (MAX_IROH_NATIVE), which the Periphery scans do not compile.
    public init(connected: Bool, admissionDenied: Bool) {
        self.connected = connected
        self.admissionDenied = admissionDenied
    }
}

public struct MaxIDNodeClose: Sendable, Equatable {
    public let code: Int64?
    public let kind: Kind

    // periphery:ignore - Used only by the opt-in native iroh build (MAX_IROH_NATIVE), which the Periphery scans do not compile.
    public enum Kind: Sendable, Equatable { case application, local, timedOut, reset, transport }

    public init(code: Int64?, kind: Kind) {
        self.code = code
        self.kind = kind
    }

    public var requiresReenrollment: Bool {
        self.kind == .application && (self.code == 1 || self.code == 2)
    }
}

public protocol MaxIDNodeConnection: Sendable {
    func openBi() async throws -> any MaxIDNodeStream
    func closed() async throws -> MaxIDNodeClose
    func close(code: Int64) async
}

protocol MaxIDNodeChannelConnection: MaxIDNodeConnection {
    func channelBinding() throws -> (clientKey: String, serverKey: String, exporter: Data)
}

public protocol MaxIDNodeStream: Sendable {
    func read(maxBytes: Int) async throws -> Data?
    func write(_ bytes: Data) async throws
    func finish() async throws
    func reset(code: Int64) async
    func stop(code: Int64) async
}

public enum MaxIDNodeTransportError: LocalizedError, Sendable, Equatable {
    case malformedFrame
    case oversizedFrame
    case truncatedFrame
    case invalidHead
    case unsupportedOpcode
    case upgradeRejected(Int)
    case webSocketClosed(UInt16?, String)
    case removed
    case closed
    case deadline
    case wrongRoute
    case nodeRoleRequired

    public var errorDescription: String? {
        switch self {
        case .removed:
            "This device no longer has access to the auro. Sign in to connect again."
        case .closed:
            "The connection to the auro closed. Reconnecting…"
        case .deadline:
            "The connection to the auro timed out. Check that it is online and try again."
        case let .upgradeRejected(status):
            "The auro declined the connection (HTTP \(status))."
        case .webSocketClosed:
            "The auro closed the connection. Try connecting again."
        case .wrongRoute, .nodeRoleRequired:
            "This connection cannot be used for the requested auro operation."
        case .malformedFrame, .oversizedFrame, .truncatedFrame, .invalidHead, .unsupportedOpcode:
            "The auro sent an invalid tunnel response. Try connecting again."
        }
    }
}

public enum MaxIDNodeTunnelProtocol {
    public static let alpn = Data("max/tunnel/1".utf8)
    static let channelALPN = "max/tunnel/2"
    // periphery:ignore - Used only by the opt-in native iroh build (MAX_IROH_NATIVE), which the Periphery scans do not compile.
    public static let keepAliveMilliseconds: UInt32 = 1000
    public static let maximumFrameBytes = 32 * 1024 * 1024
    public static let maximumHeadBytes = 64 * 1024
    public static let maximumHTTPDataBytes = 1024 * 1024
}
