import Foundation

public enum MaxAppGroup {
    public static let canonicalIdentifier = "group.ai.maxfoundation.app.shared"

    public static var identifier: String {
        let raw = Bundle.main.object(forInfoDictionaryKey: "MaxAppGroupIdentifier") as? String
        return raw?.trimmedNonEmpty ?? self.canonicalIdentifier
    }
}
