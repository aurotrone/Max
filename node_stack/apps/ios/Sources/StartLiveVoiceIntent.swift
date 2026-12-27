import AppIntents

struct StartLiveVoiceIntent: AppIntent {
    static let title: LocalizedStringResource = "Start Live Voice"
    // periphery:ignore - App Intents consumes this metadata for Siri and Shortcuts.
    static let description: IntentDescription? = IntentDescription(
        "Open the current chat in Max and start a voice conversation.")
    static let openAppWhenRun = true

    @MainActor
    func perform() async throws -> some IntentResult {
        MaxAppModelRegistry.requestLiveVoiceStart()
        return .result()
    }
}

struct MaxShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: StartLiveVoiceIntent(),
            phrases: ["Start live voice with \(.applicationName)"],
            shortTitle: "Start Live Voice",
            systemImageName: "waveform")
    }
}
