import Foundation
import MaxChatUI
import MaxKit
import MaxProtocol
import SwiftUI

enum ChatSideChat {
    static func title(_ title: String?) -> String {
        let prefix = String(localized: "Side chat")
        guard let title, !title.isEmpty, title != prefix else { return prefix }
        return "\(prefix) · \(title)"
    }

    static func canCreate(scopes: Set<String>) -> Bool {
        !scopes.isDisjoint(with: ["operator.admin", "operator.write", "operator.sessions.write"])
    }

    static func supportedRoute(on gateway: GatewayNodeSession, gatewayID: String) async -> GatewayNodeSessionRoute? {
        guard let route = await gateway.currentRoute(ifGatewayID: gatewayID),
              await gateway.supportsServerMethod("sessions.create", ifCurrentRoute: route) == true,
              await gateway.supportsServerCapability(.sessionSideChat, ifCurrentRoute: route) == true,
              let scopes = await gateway.currentOperatorScopes(ifCurrentRoute: route),
              self.canCreate(scopes: scopes) else { return nil }
        return route
    }

    static func creationFailure(_ error: Error) -> String {
        if let refusal = error as? GatewayResponseError {
            if refusal.isAuthorizationFailure || refusal.code == "FORBIDDEN" {
                return String(localized: "Side chat needs write access. Ask the session owner for permission.")
            }
            if refusal.code == "UNAVAILABLE" || refusal.retryable == true {
                return String(localized: "Side chat is temporarily unavailable. Try again in a moment.")
            }
            return String(localized: "This conversation can’t start a side chat. Try a new chat instead.")
        }
        return String(localized: "Couldn’t open Side chat. Check your Gateway connection and try again.")
    }

    static func request(
        target: MaxChatSessionTarget,
        running: Bool,
        incognito: Bool) -> MaxChatGatewayRequest
    {
        let fork = MaxChatGatewayRequests.forkSession(
            parentSessionKey: target.sessionKey,
            agentID: target.agentID ?? MaxChatSessionKey.agentID(from: target.sessionKey),
            fromLastCompleted: running)
        var params = fork.params
        params["surface"] = AnyCodable("side-chat")
        if incognito { params["incognito"] = AnyCodable(true) }
        return MaxChatGatewayRequest(method: fork.method, params: params, timeoutMs: fork.timeoutMs)
    }
}

@MainActor
struct ChatSideChatVisit: Identifiable {
    let id = UUID()
    let model: MaxChatViewModel

    init(key: String, appModel: NodeAppModel, incognito: Bool) {
        let isPrivate = incognito || MaxChatSessionEntry(key: key).isIncognitoSession
        let store = isPrivate ? nil : appModel.makeChatOfflineStore()
        let owner = appModel.chatViewModelOwnerID
        self.model = MaxChatViewModel(
            sessionKey: key,
            transport: appModel.makeChatTransport(outboxGatewayID: store?.gatewayID, incognito: isPrivate),
            activeAgentId: MaxChatSessionKey.agentID(from: key) ?? appModel.chatDeliveryAgentId,
            sessionRoutingContract: appModel.chatSessionRoutingContract,
            displayProfileID: { [weak appModel] in
                guard let appModel, appModel.chatViewModelOwnerID == owner else { return nil }
                return appModel.sidebarProfileID
            },
            transcriptCache: store,
            outbox: store)
        self.model.statusStrip.toasts = appModel.toasts
    }
}

struct ChatSideChatSheet: View {
    let visit: ChatSideChatVisit
    let assistantName: String
    let options: MaxChatDisplayOptions
    @Environment(\.dismiss) private var dismiss

    private var title: String {
        ChatSideChat.title(self.visit.model.activeSessionEntry().flatMap {
            SessionPresentation.title($0, includesRoutingFallback: false)
        })
    }

    var body: some View {
        NavigationStack {
            MaxChatView(
                viewModel: self.visit.model,
                displayOptions: self.options,
                assistantName: self.assistantName,
                showsAssistantAvatars: false,
                composerChrome: .clean,
                showsEmptyStateNotice: false,
                showsTurnRecap: false)
                .environment(
                    \.openAuroChatComposerAccessory,
                    AnyView(
                        ChatSessionApproval(
                            sessionKey: self.visit.model.sessionKey,
                            agentID: self.visit.model.currentSessionTarget.agentID,
                            agentName: self.assistantName)
                            .id(self.visit.model.sessionKey)))
                .openAuroChatComposerPanels(viewModel: self.visit.model)
                .navigationTitle(Text(verbatim: self.title))
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    MaxSheetCloseItem(identifier: "chat-side-chat-close") { self.dismiss() }
                }
        }
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
        .accessibilityIdentifier("chat-side-chat-sheet")
        .onDisappear { self.visit.model.detachTransport() }
    }
}
