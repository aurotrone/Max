import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

/// The agent's avatar, one status mark and one line, in the Dynamic Island, on the Lock Screen and
/// in StandBy.
struct MaxLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: MaxActivityAttributes.self) { context in
            let model = Model(context: context)
            MaxActivityLockScreenView(
                presentation: model.presentation,
                avatar: model.avatar,
                badge: model.badge,
                samples: model.samples,
                controls: model.controls)
                .activityBackgroundTint(MaxActivityPalette.lockBackground)
                .activitySystemActionForegroundColor(MaxActivityPalette.ink)
                .widgetURL(model.link)
        } dynamicIsland: { context in
            let model = Model(context: context)
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    MaxActivityAvatar(
                        image: model.avatar,
                        badge: model.badge,
                        size: MaxActivityMetrics.expandedAvatar,
                        dims: model.presentation.dimsAvatar)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    MaxActivityExpandedBodyView(
                        presentation: model.presentation,
                        samples: model.samples,
                        controls: model.controls)
                }
            } compactLeading: {
                MaxActivityAvatar(
                    image: model.avatar,
                    badge: model.badge,
                    size: MaxActivityMetrics.compactAvatar,
                    dims: model.presentation.dimsAvatar)
            } compactTrailing: {
                MaxActivityMarkView(mark: model.presentation.compactMark, samples: model.samples)
            } minimal: {
                MaxActivityAvatar(
                    image: model.avatar,
                    badge: model.badge,
                    size: MaxActivityMetrics.compactAvatar,
                    dims: model.presentation.dimsAvatar,
                    tone: model.presentation.minimalTone)
            }
            // The board's insets: 20 pt at the sides, 12 above the avatar, 18 below the last row.
            // The system's larger defaults would push two rows of buttons past the 160 pt limit.
            .contentMargins(.horizontal, 20, for: .expanded)
            .contentMargins(.top, 12, for: .expanded)
            .contentMargins(.bottom, 18, for: .expanded)
            .widgetURL(model.link)
            .keylineTint(model.presentation.minimalTone.map(MaxActivityPalette.tone))
        }
    }
}

/// Everything one render needs, read once from the context.
private struct Model {
    let presentation: MaxActivityPresentation
    let avatar: UIImage?
    let badge: String
    let samples: [Double]
    let sessionKey: String
    let link: URL?
    let state: MaxActivityAttributes.ContentState

    init(context: ActivityViewContext<MaxActivityAttributes>) {
        self.sessionKey = context.attributes.sessionKey
        self.state = context.state
        self.presentation = MaxActivityPresentation(state: context.state, isStale: context.isStale)
        self.avatar = MaxActivityAvatarStore.image(named: context.state.avatarFile)
        self.badge = context.state.badge ?? Self.initials(context.attributes.agentName)
        self.samples = (context.state.voiceSamples ?? []).map { Double($0) / 255 }
        self.link = MaxActivityLink.url(sessionKey: context.attributes.sessionKey)
    }

    private static func initials(_ name: String) -> String {
        let words = name.split { $0.isWhitespace || $0 == "-" || $0 == "_" }
        let value = words.prefix(2).compactMap(\.first).map(String.init).joined()
        return value.isEmpty ? "OC" : value.uppercased()
    }

    var controls: MaxActivityControls<AnyView, AnyView, AnyView, AnyView> {
        let state = self.state
        let link = self.link
        return MaxActivityControls(
            action: { action in
                switch action {
                case .deny, .allowOnce:
                    let decision: MaxActivityDecision = action == .deny ? .deny : .allowOnce
                    return AnyView(Button(intent: MaxActivityApprovalIntent(
                        approvalID: state.approvalID ?? "",
                        decision: decision))
                    {
                        MaxActivityButtonLabel(title: action.title, primary: action.isPrimary)
                    }
                    .buttonStyle(.plain))
                case let .option(number, _):
                    return AnyView(Button(intent: MaxActivityAnswerIntent(
                        questionID: state.questionID ?? "",
                        optionNumber: number))
                    {
                        MaxActivityButtonLabel(title: action.title, primary: action.isPrimary)
                    }
                    .buttonStyle(.plain))
                case .review, .answer:
                    // Review and Answer open the session, where the request waits.
                    let label = MaxActivityButtonLabel(title: action.title, primary: true)
                    guard let link else { return AnyView(label) }
                    return AnyView(Link(destination: link) { label })
                }
            },
            mute: { isMuted, size in
                AnyView(Button(intent: MaxActivityMuteIntent()) {
                    MaxActivityRoundButtonLabel(kind: .mute(on: isMuted), size: size)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(isMuted ? Text("Unmute") : Text("Mute")))
            },
            endCall: { size in
                AnyView(Button(intent: MaxActivityEndCallIntent()) {
                    MaxActivityRoundButtonLabel(kind: .endCall, size: size)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(Text("End call")))
            },
            stop: {
                AnyView(Button(intent: MaxActivityStopWorkIntent(sessionKey: self.sessionKey)) {
                    MaxActivityStopLabel()
                }
                .buttonStyle(.plain))
            })
    }
}
