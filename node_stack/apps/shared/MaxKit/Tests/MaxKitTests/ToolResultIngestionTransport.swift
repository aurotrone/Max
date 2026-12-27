@testable import MaxChatUI

struct ToolResultIngestionTransport: MaxChatTransport {
    func requestHistory(sessionKey: String) async throws -> MaxChatHistoryPayload {
        .init(sessionKey: sessionKey, sessionId: nil, messages: [], thinkingLevel: nil)
    }

    func sendMessage(
        sessionKey: String,
        message: String,
        thinking: String,
        idempotencyKey: String,
        attachments: [MaxChatAttachmentPayload]) async throws -> MaxChatSendResponse
    {
        .init(runId: idempotencyKey, status: "started")
    }

    func requestHealth(timeoutMs: Int) async throws -> Bool {
        true
    }

    func events() -> AsyncStream<MaxChatTransportEvent> {
        AsyncStream { $0.finish() }
    }
}
