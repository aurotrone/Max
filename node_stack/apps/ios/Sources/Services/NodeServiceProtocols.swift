import CoreLocation
import Foundation
import MaxKit

struct MaxCameraSnapResult: Encodable, Sendable {
    let format: String
    let base64: String
    let width: Int
    let height: Int
}

struct MaxCameraClipResult: Encodable, Sendable {
    let format: String
    let base64: String
    let durationMs: Int
    let hasAudio: Bool
}

struct MaxCameraDeviceInfo: Codable, Sendable {
    var id: String
    var name: String
    var position: String
    var deviceType: String
}

protocol CameraServicing: Sendable {
    func listDevices() async -> [MaxCameraDeviceInfo]
    func snap(
        params: MaxCameraSnapParams,
        defaultFacing: MaxCameraFacing) async throws -> MaxCameraSnapResult
    func clip(
        params: MaxCameraClipParams,
        defaultFacing: MaxCameraFacing) async throws -> MaxCameraClipResult
}

protocol ScreenRecordingServicing: Sendable {
    func record(
        screenIndex: Int?,
        durationMs: Int?,
        fps: Double?,
        includeAudio: Bool?,
        outPath: String?) async throws -> String
}

@MainActor
protocol LocationServicing: Sendable {
    func authorizationStatus() -> CLAuthorizationStatus
    func accuracyAuthorization() -> CLAccuracyAuthorization
    func authorizationSnapshot() -> LocationAuthorizationSnapshot
    func ensureAuthorization(
        mode: MaxLocationMode,
        isCurrent: @MainActor () -> Bool) async -> CLAuthorizationStatus
    func currentLocation(
        params: MaxLocationGetParams,
        desiredAccuracy: MaxLocationAccuracy,
        maxAgeMs: Int?,
        timeoutMs: Int?) async throws -> CLLocation
    func setBackgroundLocationUpdatesEnabled(_ enabled: Bool)
    func setAuthorizationChangeHandler(
        _ handler: @escaping @MainActor @Sendable (LocationAuthorizationSnapshot) -> Void)
    func startMonitoringSignificantLocationChanges(onUpdate: @escaping @Sendable (CLLocation) -> Void)
    func stopMonitoringSignificantLocationChanges()
}

@MainActor
protocol DeviceStatusServicing: Sendable {
    func status() async throws -> MaxDeviceStatusPayload
    func info() -> MaxDeviceInfoPayload
}

protocol PhotosServicing: Sendable {
    func latest(params: MaxPhotosLatestParams) async throws -> MaxPhotosLatestPayload
}

protocol ContactsServicing: Sendable {
    func search(params: MaxContactsSearchParams) async throws -> MaxContactsSearchPayload
    func add(params: MaxContactsAddParams) async throws -> MaxContactsAddPayload
}

protocol CalendarServicing: Sendable {
    func events(params: MaxCalendarEventsParams) async throws -> MaxCalendarEventsPayload
    func add(params: MaxCalendarAddParams) async throws -> MaxCalendarAddPayload
}

protocol RemindersServicing: Sendable {
    func list(params: MaxRemindersListParams) async throws -> MaxRemindersListPayload
    func add(params: MaxRemindersAddParams) async throws -> MaxRemindersAddPayload
}

protocol MotionServicing: Sendable {
    func activities(params: MaxMotionActivityParams) async throws -> MaxMotionActivityPayload
    func pedometer(params: MaxPedometerParams) async throws -> MaxPedometerPayload
}

typealias WatchMessagingStatus = MaxWatchStatusPayload

struct WatchExecApprovalResolveEvent: Codable, Equatable, Sendable {
    var replyId: String
    var approvalId: String
    var gatewayStableID: String?
    var decision: MaxWatchExecApprovalDecision
    var sentAtMs: Int64?
    var transport: String
}

typealias WatchExecApprovalSnapshotRequestItem = MaxWatchExecApprovalSnapshotRequestItem

struct WatchExecApprovalSnapshotRequestEvent: Equatable, Sendable {
    var requestId: String
    var gatewayStableID: String?
    var heldApprovals: [WatchExecApprovalSnapshotRequestItem] = []
    var sentAtMs: Int64?
    var transport: String
}

struct WatchAppSnapshotRequestEvent: Equatable, Sendable {
    var requestId: String
    var sentAtMs: Int64?
    var transport: String
}

struct WatchAppCommandEvent: Codable, Equatable, Sendable {
    var commandId: String
    var command: MaxWatchAppCommand
    var sessionKey: String?
    var gatewayStableID: String?
    var text: String?
    var sentAtMs: Int64?
    var transport: String
}

typealias WatchNotificationSendResult = MaxWatchNotifyPayload

protocol WatchMessagingServicing: AnyObject, Sendable {
    func status() async -> WatchMessagingStatus
    func setStatusHandler(_ handler: (@Sendable (WatchMessagingStatus) -> Void)?)
    func setChatDeliveryHandler(
        _ handler: (@Sendable (MaxWatchChatDeliveryCommand) async throws -> Void)?)
    func setChatDeliveryReceiptAckHandler(
        _ handler: (@Sendable (MaxWatchChatDeliveryReceiptAck) async throws -> Void)?)
    func setLegacyChatRejectedHandler(_ handler: (@Sendable () -> Void)?)
    func setExecApprovalResolveHandler(_ handler: (@Sendable (WatchExecApprovalResolveEvent) -> Void)?)
    func setExecApprovalSnapshotRequestHandler(
        _ handler: (@Sendable (WatchExecApprovalSnapshotRequestEvent) -> Void)?)
    func setAppSnapshotRequestHandler(_ handler: (@Sendable (WatchAppSnapshotRequestEvent) -> Void)?)
    func setAppCommandHandler(_ handler: (@Sendable (WatchAppCommandEvent) -> Void)?)
    func sendDirectNodeSetup(setupCode: String) async throws -> WatchNotificationSendResult
    func sendNotification(
        id: String,
        params: MaxWatchNotifyParams,
        gatewayStableID: String?,
        chatDeliveryContext: MaxWatchChatDeliveryContext?) async throws -> WatchNotificationSendResult
    func sendExecApprovalPrompt(
        _ message: MaxWatchExecApprovalPromptMessage) async throws -> WatchNotificationSendResult
    func sendExecApprovalResolved(
        _ message: MaxWatchExecApprovalResolvedMessage) async throws -> WatchNotificationSendResult
    func sendExecApprovalExpired(
        _ message: MaxWatchExecApprovalExpiredMessage) async throws -> WatchNotificationSendResult
    func syncExecApprovalSnapshot(
        _ message: MaxWatchExecApprovalSnapshotMessage) async throws -> WatchNotificationSendResult
    func syncAppSnapshot(
        _ message: MaxWatchAppSnapshotMessage) async throws -> WatchNotificationSendResult
    func sendChatDeliveryReceipt(
        _ receipt: MaxWatchChatDeliveryReceipt) async throws -> WatchNotificationSendResult
}
