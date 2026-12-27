import Foundation
import Testing
@testable import MaxKit

struct HealthCommandsTests {
    @Test func `health summary periods use the node command wire values`() throws {
        #expect(MaxHealthCommand.summary.rawValue == "health.summary")
        #expect(MaxHealthSummaryPeriod.allCases.map(\.rawValue) == ["today"])

        let params = MaxHealthSummaryParams(period: .today)
        let data = try JSONEncoder().encode(params)
        #expect(String(decoding: data, as: UTF8.self) == #"{"period":"today"}"#)
    }
}
