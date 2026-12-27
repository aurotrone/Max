import Foundation

public enum MaxNodeErrorCode: String, Codable, Sendable {
    case notPaired = "NOT_PAIRED"
    case unauthorized = "UNAUTHORIZED"
    case backgroundUnavailable = "NODE_BACKGROUND_UNAVAILABLE"
    case invalidRequest = "INVALID_REQUEST"
    case unavailable = "UNAVAILABLE"
    case notReady = "NODE_NOT_READY"
    case systemRunDenied = "SYSTEM_RUN_DENIED"
    case permissionMissing = "PERMISSION_MISSING"
}

public enum MaxPermissionState: String, Codable, Sendable {
    case notDetermined = "not-determined"
    case denied
    case restartRequired = "restart-required"
    case staleGrant = "stale-grant"
    case disabledInMax = "disabled-in-max"
}

public struct MaxPermissionDetails: Codable, Sendable, Equatable {
    public var capabilities: [String]
    public var state: MaxPermissionState

    public init(capabilities: [String], state: MaxPermissionState) {
        self.capabilities = capabilities
        self.state = state
    }
}

public struct MaxNodeError: Error, Codable, Sendable, Equatable {
    public var code: MaxNodeErrorCode
    public var message: String
    public var retryable: Bool?
    public var retryAfterMs: Int?
    public var details: MaxPermissionDetails?

    public init(
        code: MaxNodeErrorCode,
        message: String,
        retryable: Bool? = nil,
        retryAfterMs: Int? = nil,
        details: MaxPermissionDetails? = nil)
    {
        self.code = code
        self.message = message
        self.retryable = retryable
        self.retryAfterMs = retryAfterMs
        self.details = details
    }
}
