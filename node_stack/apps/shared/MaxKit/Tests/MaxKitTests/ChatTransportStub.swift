@testable import MaxChatUI

protocol ChatTransportStub: MaxChatTransport {}

extension ChatTransportStub {
    func requestHealth(timeoutMs _: Int) async throws -> Bool {
        true
    }

    func events() -> AsyncStream<MaxChatTransportEvent> {
        AsyncStream { $0.finish() }
    }
}

protocol CancellingChatTransportStub: ChatTransportStub {}

extension CancellingChatTransportStub {
    func requestHistory(sessionKey _: String) async throws -> MaxChatHistoryPayload {
        throw CancellationError()
    }

    func sendMessage(
        sessionKey _: String,
        message _: String,
        thinking _: String,
        idempotencyKey _: String,
        attachments _: [MaxChatAttachmentPayload]) async throws -> MaxChatSendResponse
    {
        throw CancellationError()
    }
}
