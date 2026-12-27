import Foundation

public enum MaxCameraCommand: String, Codable, Sendable {
    case list = "camera.list"
    case snap = "camera.snap"
    case clip = "camera.clip"
    case ptzStatus = "camera.ptz.status"
    case ptzControl = "camera.ptz.control"
}

public enum MaxCameraPTZOperation: String, Codable, Sendable {
    case set
    case move
    case home
}

public struct MaxCameraPTZAxisValues: Codable, Sendable, Equatable {
    public var panDegrees: Double?
    public var tiltDegrees: Double?
    public var zoomPercent: Double?

    public init(
        panDegrees: Double? = nil,
        tiltDegrees: Double? = nil,
        zoomPercent: Double? = nil)
    {
        self.panDegrees = panDegrees
        self.tiltDegrees = tiltDegrees
        self.zoomPercent = zoomPercent
    }
}

public struct MaxCameraPTZStatusParams: Codable, Sendable, Equatable {
    public var deviceId: String

    public init(deviceId: String) {
        self.deviceId = deviceId
    }
}

public struct MaxCameraPTZControlParams: Codable, Sendable, Equatable {
    public var deviceId: String
    public var operation: MaxCameraPTZOperation
    public var target: MaxCameraPTZAxisValues?
    public var delta: MaxCameraPTZAxisValues?

    public init(
        deviceId: String,
        operation: MaxCameraPTZOperation,
        target: MaxCameraPTZAxisValues? = nil,
        delta: MaxCameraPTZAxisValues? = nil)
    {
        self.deviceId = deviceId
        self.operation = operation
        self.target = target
        self.delta = delta
    }
}

public enum MaxCameraFacing: String, Codable, Sendable {
    case back
    case front
}

public enum MaxCameraImageFormat: String, Codable, Sendable {
    case jpg
    case jpeg
}

public enum MaxCameraVideoFormat: String, Codable, Sendable {
    case mp4
}

public struct MaxCameraSnapParams: Codable, Sendable, Equatable {
    public var facing: MaxCameraFacing?
    public var maxWidth: Int?
    public var quality: Double?
    public var format: MaxCameraImageFormat?
    public var deviceId: String?
    public var delayMs: Int?

    public init(
        facing: MaxCameraFacing? = nil,
        maxWidth: Int? = nil,
        quality: Double? = nil,
        format: MaxCameraImageFormat? = nil,
        deviceId: String? = nil,
        delayMs: Int? = nil)
    {
        self.facing = facing
        self.maxWidth = maxWidth
        self.quality = quality
        self.format = format
        self.deviceId = deviceId
        self.delayMs = delayMs
    }
}

public struct MaxCameraClipParams: Codable, Sendable, Equatable {
    public var facing: MaxCameraFacing?
    public var durationMs: Int?
    public var includeAudio: Bool?
    public var format: MaxCameraVideoFormat?
    public var deviceId: String?

    public init(
        facing: MaxCameraFacing? = nil,
        durationMs: Int? = nil,
        includeAudio: Bool? = nil,
        format: MaxCameraVideoFormat? = nil,
        deviceId: String? = nil)
    {
        self.facing = facing
        self.durationMs = durationMs
        self.includeAudio = includeAudio
        self.format = format
        self.deviceId = deviceId
    }
}
