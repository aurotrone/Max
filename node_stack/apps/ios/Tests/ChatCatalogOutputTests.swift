import XCTest
@testable import MaxChatUI

final class ChatCatalogOutputTests: XCTestCase {
    func testCatalogCutoffSurvivesCacheWithoutOfferingFullText() throws {
        let wire = Data(#"""
        [
          {"role":"assistant","content":"Partial","__max":{"catalogSource":true,"catalogTruncated":true}},
          {"role":"assistant","content":"[Output truncated]","__max":{"catalogSource":true}},
          {"role":"assistant","content":"Short preview","__max":{"truncated":true}},
          {"role":"assistant","content":"Still readable","__max":{"catalogTruncated":"true"}}
        ]
        """#.utf8)
        let decoder = JSONDecoder()
        let messages = try decoder.decode([MaxChatMessage].self, from: wire)
        let cached = try decoder.decode([MaxChatMessage].self, from: JSONEncoder().encode(messages))
        XCTAssertEqual(cached.map { $0.sourceMetadata?.catalogSource }, [true, true, nil, nil])
        XCTAssertEqual(cached.map { $0.sourceMetadata?.catalogTruncated }, [true, nil, nil, nil])
        XCTAssertEqual(cached.map(\.isTruncated), [false, false, true, false])
    }

    func testCatalogCutoffStaysWithItsToolOutput() throws {
        let wire = Data(#"""
        [
          {"role":"assistant","content":[{"type":"toolResult","toolCallId":"one","name":"read",
           "content":[{"type":"text","text":"Partial"}]}],"__max":{"catalogSource":true,"catalogTruncated":true}},
          {"role":"assistant","content":[{"type":"toolResult","toolCallId":"two","name":"read",
           "content":[{"type":"text","text":"Complete"}]}],"__max":{"catalogSource":true}}
        ]
        """#.utf8)
        let decoder = JSONDecoder()
        let messages = try decoder.decode([MaxChatMessage].self, from: wire)
        let cached = try decoder.decode([MaxChatMessage].self, from: JSONEncoder().encode(messages))
        let items = cached.flatMap(\.ingestedMessages).flatMap { ChatToolActivity.items(message: $0) }
        XCTAssertEqual(items.map(\.id), ["one", "two"])
        XCTAssertEqual(items.map(\.resultText), ["Partial", "Complete"])
        XCTAssertEqual(items.map(\.isCatalogTruncated), [true, false])
    }
}
