import Testing
@testable import Max

struct InvalidStartupConfigErrorTests {
    private let reported = "Cannot prepare client credentials with invalid config at /tmp/max.json. " +
        "meta.migrations: Unrecognized key: \"unsupportedMarker\""

    @Test func `keeps the reported problems and ignores surrounding output`() throws {
        let diagnostic = "warning: unrelated\n\(self.reported)\n[max] trailing line"

        let error = try #require(InvalidStartupConfigError(diagnostic: diagnostic))

        #expect(error.detail ==
            "/tmp/max.json. meta.migrations: Unrecognized key: \"unsupportedMarker\"")
        #expect(error.localizedDescription.contains("unsupportedMarker"))
        #expect(!error.localizedDescription.contains("trailing line"))
    }

    @Test func `offers both a compatible app and a doctor repair`() throws {
        let error = try #require(InvalidStartupConfigError(diagnostic: self.reported))

        #expect(error.localizedDescription.contains("install a compatible Max app"))
        #expect(error.localizedDescription.contains("max doctor --fix"))
    }

    @Test func `bounds a very long report`() throws {
        let error = try #require(InvalidStartupConfigError(
            diagnostic: self.reported + String(repeating: "x", count: 5000)))

        #expect(error.detail.count == 1000)
    }

    @Test(arguments: [
        "",
        "Credential preparation did not complete.",
        "Cannot prepare client credentials with invalid config at ",
    ])
    func `ignores other failures`(_ diagnostic: String) {
        #expect(InvalidStartupConfigError(diagnostic: diagnostic) == nil)
    }
}
