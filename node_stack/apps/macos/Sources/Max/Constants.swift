import Foundation

// Stable identifier used for both the macOS LaunchAgent label and Nix-managed defaults suite.
// nix-max writes app defaults into this suite to survive app bundle identifier churn.
let launchdLabel = "ai.max.mac"
var gatewayLaunchdLabel: String {
    AppProfile.current.gatewayLaunchAgentLabel
}

let nodeLaunchdLabel = "ai.max.node"
let onboardingVersionKey = "max.onboardingVersion"
let onboardingSeenKey = "max.onboardingSeen"
/// Fingerprint of the config file's `gateway` section at the moment the user chose "Set up later".
/// While it matches the file, the app has no primary Gateway; any other writer's edit retires it.
let primaryGatewayDeferredFingerprintKey = "max.primaryGatewayDeferredFingerprint"
let onboardingSystemAgentPendingKey = "max.onboardingSystemAgentPending"
// Pre-rename releases persisted pending activations under the Crestodian key.
let onboardingSystemAgentPendingRetiredKey = "max.onboardingCrestodianPending"
let currentOnboardingVersion = 8
let pauseDefaultsKey = "max.pauseEnabled"
let iconAnimationsEnabledKey = "max.iconAnimationsEnabled"
let swabbleEnabledKey = "max.swabbleEnabled"
let swabbleTriggersKey = "max.swabbleTriggers"
let voiceWakeTriggerChimeKey = "max.voiceWakeTriggerChime"
let voiceWakeSendChimeKey = "max.voiceWakeSendChime"
let showDockIconKey = "max.showDockIcon"
let nativeExperienceEnabledKey = "max.nativeExperienceEnabled"
let appIconStyleKey = "max.appIconStyle"
let defaultVoiceWakeTriggers = ["max"]
let voiceWakeMaxWords = 32
let voiceWakeMaxWordLength = 64
let voiceWakeMicKey = "max.voiceWakeMicID"
let voiceWakeMicNameKey = "max.voiceWakeMicName"
let voiceWakeLocaleKey = "max.voiceWakeLocaleID"
let voiceWakeAdditionalLocalesKey = "max.voiceWakeAdditionalLocaleIDs"
let voicePushToTalkEnabledKey = "max.voicePushToTalkEnabled"
let voiceWakeTriggersTalkModeKey = "max.voiceWakeTriggersTalkMode"
let talkEnabledKey = "max.talkEnabled"
let talkRealtimeRelayEnabledKey = "max.talkRealtimeRelayEnabled"
let talkPhaseSoundsEnabledKey = "max.talkPhaseSoundsEnabled"
let talkShiftToStopEnabledKey = "max.talkShiftToStopEnabled"
let iconOverrideKey = "max.iconOverride"
let connectionModeKey = "max.connectionMode"
let hostsLocalGatewayWithRemotePrimaryKey = "max.localGateway.hostWithRemotePrimary"
let remoteTargetKey = "max.remoteTarget"
let remoteIdentityKey = "max.remoteIdentity"
let remoteProjectRootKey = "max.remoteProjectRoot"
let remoteCliPathKey = "max.remoteCliPath"
let canvasEnabledKey = "max.canvasEnabled"
let quickChatEnabledKey = "max.quickChatEnabled"
let cameraEnabledKey = "max.cameraEnabled"
let desktopSharingEnabledKey = "max.desktopSharingEnabled"
let computerControlEnabledKey = "max.computerControlEnabled"
let computerControlProviderKey = "max.computerControlProvider"
let cookieSyncEnabledKey = "max.cookieSyncEnabled"
let cookieSyncIntoProfileKey = "max.cookieSyncIntoProfile"
let cookieSyncDomainsKey = "max.cookieSyncDomains"

func isTalkRealtimeRelayEnabled(defaults: UserDefaults = AppDefaults.standard) -> Bool {
    defaults.object(forKey: talkRealtimeRelayEnabledKey) as? Bool ?? false
}

func isComputerControlEnabled(
    defaults: UserDefaults = AppDefaults.standard,
    launchPlan: AppLaunchRuntimePlan = .current) -> Bool
{
    // object(forKey:) preserves an explicit false; bool(forKey:) would conflate it with an unset default.
    let storedValue = defaults.object(forKey: computerControlEnabledKey) as? Bool ?? true
    return launchPlan.resolveComputerControlEnabled(storedValue)
}

let activeComputerPresenceEnabledKey = "max.activeComputerPresenceEnabled"
let locationModeKey = "max.locationMode"
let locationPreciseKey = "max.locationPreciseEnabled"
let peekabooBridgeEnabledKey = "max.peekabooBridgeEnabled"
let deepLinkKeyKey = "max.deepLinkKey"
let cliInstallPromptedVersionKey = "max.cliInstallPromptedVersion"
let cliInstallPolicyKey = "max.cliInstallPolicy"
let cliManagedRestartPendingKey = "max.cliManagedRestartPending"
let postAppUpdateReceiptKey = "max.postAppUpdateReceipt"
let lastLaunchedAppVersionKey = "max.lastLaunchedAppVersion"
let cliValidatedExecutableKey = "max.cliValidatedExecutable"
let cliValidatedVersionKey = "max.cliValidatedVersion"
let macNodeIdentityProfileKey = "max.macNodeIdentityProfile"
let heartbeatsEnabledKey = "max.heartbeatsEnabled"
let debugPaneEnabledKey = "max.debugPaneEnabled"
let debugFileLogEnabledKey = "max.debug.fileLogEnabled"
let appLogLevelKey = "max.debug.appLogLevel"

let nativeConversationForcedKey = "max.chat.useNativeConversation"
