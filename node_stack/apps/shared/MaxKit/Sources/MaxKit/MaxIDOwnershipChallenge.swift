import CryptoKit
import Foundation

struct MaxIDOwnershipChallenge: Sendable {
    enum Purpose: String {
        case ownership
    }

    static let profile = "ML-DSA-87"

    @available(macOS 26, iOS 26, watchOS 26, tvOS 26, visionOS 26, *)
    static func keyID(_ key: MLDSA87.PublicKey, purpose: Purpose) -> String {
        let body = MaxIDCanonicalJSON.object([
            "profile": .string(Self.profile),
            "purpose": .string(purpose.rawValue),
            "publicKey": .string(MaxIDNodeIdentity.base64URL(key.rawRepresentation)),
        ])
        let digest = SHA256.hash(data: Data("max/key-id/v2\0".utf8) + body.encoded)
        return MaxIDNodeIdentity.base64URL(Data(digest))
    }
}
