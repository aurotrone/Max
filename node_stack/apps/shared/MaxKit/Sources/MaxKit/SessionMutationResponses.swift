import Foundation

public struct MaxSessionsCompactResponse: Decodable, Sendable {
    public let ok: Bool
    public let reason: String?

    public static func requireSuccess(from data: Data) throws {
        let response = try JSONDecoder().decode(Self.self, from: data)
        guard response.ok else {
            throw MaxSessionsCompactError(reason: response.reason)
        }
    }
}

struct MaxSessionsCompactError: Error, LocalizedError, Sendable {
    let reason: String?

    var errorDescription: String? {
        self.reason?.trimmedNonEmpty ?? "Thread compaction failed"
    }
}
