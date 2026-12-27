import XCTest
@testable import MaxChatUI

final class ChatComposerSlashQueryTests: XCTestCase {
    func testPanelCompletesTheNameBeingTyped() {
        XCTAssertEqual(MaxChatComposer.slashQuery(forDraft: "/"), "")
        XCTAssertEqual(MaxChatComposer.slashQuery(forDraft: "/emil"), "emil")
        XCTAssertEqual(MaxChatComposer.slashQuery(forDraft: "  /emil_design_eng"), "emil_design_eng")
    }

    func testSpaceAfterTheNameClosesThePanel() {
        XCTAssertNil(MaxChatComposer.slashQuery(forDraft: "/emil_design_eng "))
        XCTAssertNil(MaxChatComposer.slashQuery(forDraft: "/release check this"))
        XCTAssertNil(MaxChatComposer.slashQuery(forDraft: "/new\n"))
        XCTAssertNil(MaxChatComposer.slashQuery(forDraft: "/ "))
    }

    func testSkillKeepsThePanelForItsArgument() {
        XCTAssertEqual(MaxChatComposer.slashQuery(forDraft: "/skill"), "skill")
        XCTAssertEqual(MaxChatComposer.slashQuery(forDraft: "/skill "), "skill ")
        XCTAssertEqual(MaxChatComposer.slashQuery(forDraft: "/skill git"), "skill git")
        XCTAssertNil(MaxChatComposer.slashQuery(forDraft: "/skill github "))
    }

    func testOtherTextHasNoPanel() {
        XCTAssertNil(MaxChatComposer.slashQuery(forDraft: "hello /emil"))
        XCTAssertNil(MaxChatComposer.slashQuery(forDraft: "//not a command"))
    }
}
