import Foundation

public enum MaxDeviceCommand: String, Codable, Sendable {
    case status = "device.status"
    case info = "device.info"
}

public enum MaxBatteryState: String, Codable, Sendable {
    case unknown
    case unplugged
    case charging
    case full
}

public enum MaxThermalState: String, Codable, Sendable {
    case nominal
    case fair
    case serious
    case critical
}

public enum MaxNetworkPathStatus: String, Codable, Sendable {
    case satisfied
    case unsatisfied
    case requiresConnection
}

public enum MaxNetworkInterfaceType: String, Codable, Sendable {
    case wifi
    case cellular
    case wired
    case other
}

public struct MaxBatteryStatusPayload: Codable, Sendable, Equatable {
    public var level: Double?
    public var levelPercent: Int?
    public var state: MaxBatteryState
    public var lowPowerModeEnabled: Bool

    public init(
        level: Double?,
        state: MaxBatteryState,
        lowPowerModeEnabled: Bool,
        levelPercent: Int? = nil)
    {
        self.level = level
        self.levelPercent = levelPercent
        self.state = state
        self.lowPowerModeEnabled = lowPowerModeEnabled
    }
}

public struct MaxThermalStatusPayload: Codable, Sendable, Equatable {
    public var state: MaxThermalState

    public init(state: MaxThermalState) {
        self.state = state
    }
}

public struct MaxStorageStatusPayload: Codable, Sendable, Equatable {
    public var totalBytes: Int64
    public var freeBytes: Int64
    public var usedBytes: Int64

    public init(totalBytes: Int64, freeBytes: Int64, usedBytes: Int64) {
        self.totalBytes = totalBytes
        self.freeBytes = freeBytes
        self.usedBytes = usedBytes
    }
}

public struct MaxNetworkStatusPayload: Codable, Sendable, Equatable {
    public var status: MaxNetworkPathStatus
    public var isExpensive: Bool
    public var isConstrained: Bool
    public var interfaces: [MaxNetworkInterfaceType]

    public init(
        status: MaxNetworkPathStatus,
        isExpensive: Bool,
        isConstrained: Bool,
        interfaces: [MaxNetworkInterfaceType])
    {
        self.status = status
        self.isExpensive = isExpensive
        self.isConstrained = isConstrained
        self.interfaces = interfaces
    }
}

public struct MaxDeviceStatusPayload: Codable, Sendable, Equatable {
    public var battery: MaxBatteryStatusPayload
    public var thermal: MaxThermalStatusPayload
    public var storage: MaxStorageStatusPayload
    public var network: MaxNetworkStatusPayload
    public var uptimeSeconds: Double

    public init(
        battery: MaxBatteryStatusPayload,
        thermal: MaxThermalStatusPayload,
        storage: MaxStorageStatusPayload,
        network: MaxNetworkStatusPayload,
        uptimeSeconds: Double)
    {
        self.battery = battery
        self.thermal = thermal
        self.storage = storage
        self.network = network
        self.uptimeSeconds = uptimeSeconds
    }
}

public struct MaxDeviceInfoPayload: Codable, Sendable, Equatable {
    public var deviceName: String
    public var modelIdentifier: String
    public var systemName: String
    public var systemVersion: String
    public var appVersion: String
    public var appBuild: String
    public var locale: String

    public init(
        deviceName: String,
        modelIdentifier: String,
        systemName: String,
        systemVersion: String,
        appVersion: String,
        appBuild: String,
        locale: String)
    {
        self.deviceName = deviceName
        self.modelIdentifier = modelIdentifier
        self.systemName = systemName
        self.systemVersion = systemVersion
        self.appVersion = appVersion
        self.appBuild = appBuild
        self.locale = locale
    }
}
