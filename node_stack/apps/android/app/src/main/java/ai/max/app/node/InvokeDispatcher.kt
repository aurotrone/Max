package ai.max.app.node

import ai.max.app.gateway.InvokeResult
import ai.max.app.protocol.MaxCalendarCommand
import ai.max.app.protocol.MaxCallLogCommand
import ai.max.app.protocol.MaxCameraCommand
import ai.max.app.protocol.MaxCapability
import ai.max.app.protocol.MaxContactsCommand
import ai.max.app.protocol.MaxDeviceCommand
import ai.max.app.protocol.MaxLocationCommand
import ai.max.app.protocol.MaxMobileUiCommand
import ai.max.app.protocol.MaxMotionCommand
import ai.max.app.protocol.MaxNotificationsCommand
import ai.max.app.protocol.MaxPhotosCommand
import ai.max.app.protocol.MaxSmsCommand
import ai.max.app.protocol.MaxSystemCommand
import ai.max.app.protocol.MaxTalkCommand

/** Owns Android command bindings and their live advertised/invoke availability. */
class InvokeDispatcher(
  cameraHandler: CameraHandler,
  locationHandler: LocationHandler,
  deviceHandler: DeviceHandler,
  notificationsHandler: NotificationsHandler,
  systemHandler: SystemHandler,
  talkHandler: TalkHandler,
  photosHandler: PhotosHandler,
  contactsHandler: ContactsHandler,
  calendarHandler: CalendarHandler,
  motionHandler: MotionHandler,
  smsHandler: SmsHandler,
  debugHandler: DebugHandler,
  callLogHandler: CallLogHandler,
  mobileUiHandler: MobileUiHandler,
  private val isForeground: () -> Boolean,
  cameraEnabled: () -> Boolean,
  locationEnabled: () -> Boolean,
  sendSmsAvailable: () -> Boolean,
  private val readSmsAvailable: () -> Boolean,
  smsSearchPossible: () -> Boolean,
  callLogAvailable: () -> Boolean,
  photosAvailable: () -> Boolean,
  installedAppsSharingEnabled: () -> Boolean,
  debugBuild: () -> Boolean,
  motionActivityAvailable: () -> Boolean,
  motionPedometerAvailable: () -> Boolean,
  mobileUiAvailable: () -> Boolean,
  private val voiceWakeAvailable: () -> Boolean,
) {
  private class CommandGate(
    val isAvailable: () -> Boolean,
    val unavailable: InvokeResult,
    val isAdvertised: () -> Boolean = isAvailable,
  )

  private class Command(
    val name: String,
    val invoke: suspend (String?) -> InvokeResult,
    val gate: CommandGate? = null,
    val requiresForeground: Boolean = false,
  )

  private val cameraGate =
    CommandGate(cameraEnabled, nodeInvokeError("CAMERA_DISABLED", "enable Camera in Settings"))
  private val locationGate =
    CommandGate(locationEnabled, nodeInvokeError("LOCATION_DISABLED", "enable Location in Settings"))
  private val motionActivityGate =
    CommandGate(motionActivityAvailable, nodeInvokeError("MOTION_UNAVAILABLE", "accelerometer not available"))
  private val motionPedometerGate =
    CommandGate(motionPedometerAvailable, nodeInvokeError("PEDOMETER_UNAVAILABLE", "step counter not available"))
  private val smsUnavailable = nodeInvokeError("SMS_UNAVAILABLE", "SMS not available on this device")
  private val smsSendGate = CommandGate(sendSmsAvailable, smsUnavailable)
  private val smsSearchGate =
    CommandGate(
      isAvailable = { readSmsAvailable() || smsSearchPossible() },
      unavailable = smsUnavailable,
      // Search is advertised before READ_SMS is granted so its handler can request permission.
      isAdvertised = smsSearchPossible,
    )
  private val callLogGate =
    CommandGate(callLogAvailable, nodeInvokeError("CALL_LOG_UNAVAILABLE", "call log not available on this build"))
  private val photosGate =
    CommandGate(photosAvailable, nodeInvokeError("PHOTOS_UNAVAILABLE", "photos not available on this build"))
  private val installedAppsGate =
    CommandGate(installedAppsSharingEnabled, nodeInvokeError("INSTALLED_APPS_SHARING_DISABLED", "enable Installed Apps in Settings"))
  private val debugGate =
    CommandGate(debugBuild, nodeInvokeError("INVALID_REQUEST", "unknown command"))
  private val mobileUiGate =
    CommandGate(mobileUiAvailable, nodeInvokeError("MOBILE_UI_UNAVAILABLE", "accessibility service is not connected"))

  // Keep protocol ordering stable. The same entries advertise and dispatch each bound handler.
  private val commands =
    listOf(
      Command(MaxSystemCommand.Notify.rawValue, systemHandler::handleSystemNotify),
      Command(MaxTalkCommand.PttStart.rawValue, talkHandler::handlePttStart),
      Command(MaxTalkCommand.PttStop.rawValue, talkHandler::handlePttStop),
      Command(MaxTalkCommand.PttCancel.rawValue, talkHandler::handlePttCancel),
      Command(MaxTalkCommand.PttOnce.rawValue, talkHandler::handlePttOnce, requiresForeground = true),
      Command(MaxCameraCommand.List.rawValue, cameraHandler::handleList, cameraGate, requiresForeground = true),
      Command(MaxCameraCommand.Snap.rawValue, cameraHandler::handleSnap, cameraGate, requiresForeground = true),
      Command(MaxCameraCommand.Clip.rawValue, cameraHandler::handleClip, cameraGate, requiresForeground = true),
      Command(MaxLocationCommand.Get.rawValue, locationHandler::handleLocationGet, locationGate),
      Command(MaxDeviceCommand.Status.rawValue, deviceHandler::handleDeviceStatus),
      Command(MaxDeviceCommand.Info.rawValue, deviceHandler::handleDeviceInfo),
      Command(MaxDeviceCommand.Permissions.rawValue, deviceHandler::handleDevicePermissions),
      Command(MaxDeviceCommand.Health.rawValue, deviceHandler::handleDeviceHealth),
      Command(MaxDeviceCommand.Apps.rawValue, deviceHandler::handleDeviceApps, installedAppsGate),
      Command(MaxNotificationsCommand.List.rawValue, notificationsHandler::handleNotificationsList),
      Command(MaxNotificationsCommand.Actions.rawValue, notificationsHandler::handleNotificationsActions),
      Command(MaxPhotosCommand.Latest.rawValue, photosHandler::handlePhotosLatest, photosGate),
      Command(MaxContactsCommand.Search.rawValue, contactsHandler::handleContactsSearch),
      Command(MaxContactsCommand.Add.rawValue, contactsHandler::handleContactsAdd),
      Command(MaxCalendarCommand.Events.rawValue, calendarHandler::handleCalendarEvents),
      Command(MaxCalendarCommand.Add.rawValue, calendarHandler::handleCalendarAdd),
      Command(MaxMotionCommand.Activity.rawValue, motionHandler::handleMotionActivity, motionActivityGate),
      Command(MaxMotionCommand.Pedometer.rawValue, motionHandler::handleMotionPedometer, motionPedometerGate),
      Command(MaxSmsCommand.Send.rawValue, smsHandler::handleSmsSend, smsSendGate),
      Command(MaxSmsCommand.Search.rawValue, smsHandler::handleSmsSearch, smsSearchGate),
      Command(MaxCallLogCommand.Search.rawValue, callLogHandler::handleCallLogSearch, callLogGate),
      Command(MaxMobileUiCommand.Observe.rawValue, mobileUiHandler::handleObserve, mobileUiGate),
      Command(MaxMobileUiCommand.Act.rawValue, mobileUiHandler::handleAct, mobileUiGate),
      Command("debug.logs", { debugHandler.handleLogs() }, debugGate),
      Command("debug.ed25519", { debugHandler.handleEd25519() }, debugGate),
    )
  private val commandsByName = commands.associateBy(Command::name)

  suspend fun handleInvoke(
    command: String,
    paramsJson: String?,
  ): InvokeResult {
    val binding = commandsByName[command] ?: return nodeInvokeError("INVALID_REQUEST", "unknown command")
    if (binding.requiresForeground && !isForeground()) {
      return nodeInvokeError("NODE_BACKGROUND_UNAVAILABLE", "command requires foreground")
    }
    val gate = binding.gate
    if (gate != null && !gate.isAvailable()) return gate.unavailable
    return binding.invoke(paramsJson)
  }

  fun buildInvokeCommands(): List<String> = commands.filter { it.gate?.isAdvertised?.invoke() != false }.map(Command::name)

  fun buildCapabilities(): List<String> =
    buildList {
      add(MaxCapability.Device.rawValue)
      add(MaxCapability.Notifications.rawValue)
      add(MaxCapability.System.rawValue)
      if (cameraGate.isAvailable()) add(MaxCapability.Camera.rawValue)
      // A promptable search alone does not advertise the SMS capability.
      if (smsSendGate.isAvailable() || readSmsAvailable()) add(MaxCapability.Sms.rawValue)
      add(MaxCapability.Talk.rawValue)
      if (locationGate.isAvailable()) add(MaxCapability.Location.rawValue)
      if (photosGate.isAvailable()) add(MaxCapability.Photos.rawValue)
      add(MaxCapability.Contacts.rawValue)
      add(MaxCapability.Calendar.rawValue)
      if (motionActivityGate.isAvailable() || motionPedometerGate.isAvailable()) add(MaxCapability.Motion.rawValue)
      if (callLogGate.isAvailable()) add(MaxCapability.CallLog.rawValue)
      if (voiceWakeAvailable()) add(MaxCapability.VoiceWake.rawValue)
      if (mobileUiGate.isAvailable()) add(MaxCapability.MobileUI.rawValue)
    }
}

/** Talk-mode command adapter implemented by the voice subsystem. */
interface TalkHandler {
  /** Starts a push-to-talk capture session and keeps it open until stop or cancel. */
  suspend fun handlePttStart(paramsJson: String?): InvokeResult

  /** Finishes the active push-to-talk capture and submits recognized speech. */
  suspend fun handlePttStop(paramsJson: String?): InvokeResult

  /** Aborts the active push-to-talk capture without submitting speech. */
  suspend fun handlePttCancel(paramsJson: String?): InvokeResult

  /** Runs a bounded one-shot push-to-talk capture. */
  suspend fun handlePttOnce(paramsJson: String?): InvokeResult
}
