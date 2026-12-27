import CryptoKit
import Foundation

@available(macOS 26, iOS 26, watchOS 26, tvOS 26, visionOS 26, *)
struct MaxIDV2Route: Sendable {
    private typealias JSON = MaxIDCanonicalJSON
    private typealias Identity = MaxIDNodeIdentity

    let serverKey: String
    let routeDigest: String
    let revision: Int64
    let gatewayKey: String
    let bindingDigest: String
    let text: String

    init(
        binding: MaxIDCanonicalJSON,
        bindingDigest: String,
        context: MaxIDClientRecoveryContext,
        hostname: String,
        text: String,
        previous: MaxIDV2Route?) throws
    {
        if let previous {
            guard previous.bindingDigest == bindingDigest else { throw MaxIDNodeEnrollmentError.rootMismatch }
            if previous.text.utf8.elementsEqual(text.utf8) {
                _ = try Self.verifyBinding(binding, bindingDigest: bindingDigest, context: context, hostname: hostname)
                self = previous
                return
            }
        }
        try self.init(
            binding: binding,
            bindingDigest: bindingDigest,
            context: context,
            hostname: hostname,
            text: text,
            predecessor: previous?.checkpoint ?? .null)
    }

    var checkpoint: MaxIDCanonicalJSON {
        .object([
            "bindingDigest": .string(self.bindingDigest), "routeDigest": .string(self.routeDigest),
            "revision": .integer(self.revision),
        ])
    }

    init(
        binding: MaxIDCanonicalJSON,
        bindingDigest: String,
        context: MaxIDClientRecoveryContext,
        hostname: String,
        text: String,
        predecessor: MaxIDCanonicalJSON) throws
    {
        let gateway = try Self.verifyBinding(
            binding,
            bindingDigest: bindingDigest,
            context: context,
            hostname: hostname)
        let revision: Int64
        let prior: JSON
        if predecessor == .null {
            revision = 0
            prior = .null
        } else {
            let fields = try predecessor.fields(["bindingDigest", "routeDigest", "revision"])
            guard fields["bindingDigest"] == .string(bindingDigest)
            else { throw MaxIDNodeEnrollmentError.rollback }
            revision = try fields["revision"]!.number() + 1
            guard revision <= 9_007_199_254_740_991 else { throw MaxIDNodeEnrollmentError.malformed }
            prior = fields["routeDigest"]!
            _ = try Identity.decodeBase64URL(prior.text(), count: 32)
        }
        guard text.utf8.count <= 8192 else { throw MaxIDNodeEnrollmentError.responseTooLarge }
        let data = Data(text.utf8)
        guard case let .object(route) = try JSON.parse(data),
              case let .string(serverKey) = route["serverKey"],
              case let .string(signature) = route["signature"]
        else { throw MaxIDNodeEnrollmentError.malformed }
        _ = try Identity.unhex(serverKey, prefix: "iroh:")
        guard route["revision"] == .integer(revision), route["predecessorDigest"] == prior else {
            throw MaxIDNodeEnrollmentError.rollback
        }
        var body: [String: JSON] = [
            "v": .integer(2), "kind": .string("discovery-route"),
            "profile": .string(MaxIDOwnershipChallenge.profile),
            "bindingDigest": .string(bindingDigest), "serverKey": .string(serverKey),
            "revision": .integer(revision), "predecessorDigest": prior,
        ]
        let message = Data("max/discovery-route/v2\0".utf8) + JSON.object(body).encoded
        body["signature"] = .string(signature)
        guard JSON.object(body).encoded == data else { throw MaxIDNodeEnrollmentError.malformed }
        let proof = try Identity.decodeBase64URL(signature, count: 4627)
        guard gateway.isValidSignature(proof, for: message) else { throw MaxIDNodeEnrollmentError.badSignature }

        self.serverKey = serverKey
        self.routeDigest = Self.digest(message)
        self.revision = revision
        self.gatewayKey = Identity.base64URL(gateway.rawRepresentation)
        self.bindingDigest = bindingDigest
        self.text = text
    }

    static func predecessor(text: String, bindingDigest: String) throws -> MaxIDCanonicalJSON {
        guard text.utf8.count <= 8192, case let .object(route) = try JSON.parse(Data(text.utf8)),
              let revision = try route["revision"]?.number(), let prior = route["predecessorDigest"]
        else { throw MaxIDNodeEnrollmentError.malformed }
        guard revision > 0 else { return .null }
        return .object([
            "bindingDigest": .string(bindingDigest), "routeDigest": prior, "revision": .integer(revision - 1),
        ])
    }

    static func verifyBinding(
        _ binding: MaxIDCanonicalJSON,
        bindingDigest: String,
        context: MaxIDClientRecoveryContext,
        hostname: String) throws -> MLDSA87.PublicKey
    {
        guard MaxIDNodeEnrollmentLink.validHostname(hostname), !hostname.contains(":") else {
            throw MaxIDNodeEnrollmentError.wrongHost
        }
        guard case let .object(fields) = binding,
              case let .string(ownerID) = fields["accountId"],
              case let .string(ownerKey) = fields["ownerKey"],
              case let .string(gatewayKey) = fields["gatewayKey"],
              case let .string(grantDigest) = fields["grantDigest"],
              ownerKey != gatewayKey,
              [ownerID, context.auroID, context.generation].allSatisfy(MaxIDClientRecoveryContext.validField),
              context.role == .node ? context.accountID.isEmpty :
              MaxIDClientRecoveryContext.validField(context.accountID),
              ownerID.utf8.elementsEqual(context.accountID.utf8) == (context.role == .owner)
        else { throw MaxIDNodeEnrollmentError.malformed }
        _ = try Identity.decodeBase64URL(grantDigest, count: 32)
        let profile = JSON.string(MaxIDOwnershipChallenge.profile)
        let expected = JSON.object([
            "v": .integer(2), "kind": .string("auro-binding"), "profile": profile,
            "role": .string("owner"), "auroId": .string(context.auroID), "generation": .string(context.generation),
            "accountId": .string(ownerID), "rootPin": .string(context.rootPin), "hostname": .string(hostname),
            "ownerKey": .string(ownerKey), "gatewayKey": .string(gatewayKey), "grantDigest": .string(grantDigest),
            "revision": .integer(0), "keyRevision": .integer(0), "predecessorDigest": .null,
        ]).encoded
        let digest = Self.digest(Data("max/auro-binding/v2\0".utf8) + expected)
        guard binding.encoded == expected, digest.utf8.elementsEqual(bindingDigest.utf8)
        else { throw MaxIDNodeEnrollmentError.rootMismatch }

        let owner = try MLDSA87.PublicKey(rawRepresentation: Identity.decodeBase64URL(ownerKey, count: 2592))
        let gateway = try MLDSA87.PublicKey(rawRepresentation: Identity.decodeBase64URL(gatewayKey, count: 2592))
        let gatewayID = Self.digest(Data("max/key-id/v2\0".utf8) + JSON.object([
            "profile": profile, "purpose": .string("gateway"), "publicKey": .string(gatewayKey),
        ]).encoded)
        let pin = Self.digest(Data("max/initial-trust/v2\0".utf8) + JSON.object([
            "accountId": .string(ownerID), "auroId": .string(context.auroID), "generation": .string(context.generation),
            "ownerKeyId": .string(MaxIDOwnershipChallenge.keyID(owner, purpose: .ownership)),
            "gatewayKeyId": .string(gatewayID),
        ]).encoded)
        guard pin.utf8.elementsEqual(context.rootPin.utf8) else { throw MaxIDNodeEnrollmentError.rootMismatch }
        return gateway
    }

    private static func digest(_ data: Data) -> String {
        Identity.base64URL(Data(SHA256.hash(data: data)))
    }
}
