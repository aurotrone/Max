import CryptoKit
import Foundation

enum MaxIDStatement {
    static func sign(_ type: String, body: MaxIDCanonicalJSON, signer: MaxIDNodeIdentity) throws
        -> MaxIDCanonicalJSON
    {
        let signature = try signer.sign(Data("max/\(type)/v1\0".utf8) + body.encoded)
        return .object([
            "v": .integer(1),
            "type": .string(type),
            "body": body,
            "signer": .string(signer.signingKey),
            "alg": .string("ed25519"),
            "sig": .string(MaxIDNodeIdentity.base64URL(signature)),
        ])
    }

    static func fingerprint(_ key: String) throws -> String {
        let prefix = key.hasPrefix("iroh:") ? "iroh:" : "ed25519:"
        return try "fp:" + MaxIDNodeIdentity.hex(SHA256.hash(data: MaxIDNodeIdentity.unhex(
            key,
            prefix: prefix)))
    }

    static func peerKeyProof(accountID: String, device: MaxIDNodeIdentity, peer: MaxIDNodeIdentity, ts: Int64)
        throws -> String
    {
        let parts = MaxIDCanonicalJSON.object([
            "account_id": .string(accountID),
            "device_pub": .string(device.signingKey),
            "peer_key": .string(peer.peerKey),
            "ts": .integer(ts),
        ])
        return try MaxIDNodeIdentity
            .base64URL(peer.sign(Data("max/peer-key-proof/v1\0".utf8) + parts.encoded))
    }
}

enum MaxIDRecoveryKit {
    private static let alphabet = Array("0123456789ABCDEFGHJKMNPQRSTVWXYZ".utf8)

    static func decode(_ text: String) throws -> Data {
        let compact = text.filter { !$0.isWhitespace && $0 != "-" }.uppercased()
        guard compact.hasPrefix("OCK1") else { throw MaxIDNodeEnrollmentError.malformed }
        var payload = try Self.crockford(String(compact.dropFirst(4)), count: 19)
        defer { payload.resetBytes(in: 0..<payload.count) }
        let body = payload.prefix(17)
        guard body.first == 1, Data(SHA256.hash(data: body).prefix(2)) == payload.suffix(2) else {
            throw MaxIDNodeEnrollmentError.malformed
        }
        return Data(body.dropFirst())
    }

    static func root(_ text: String) throws -> MaxIDNodeIdentity {
        var secret = try Self.decode(text)
        defer { secret.resetBytes(in: 0..<secret.count) }
        var seed = HKDF<SHA256>.deriveKey(
            inputKeyMaterial: SymmetricKey(data: secret),
            salt: Data("max/owner-root/v1".utf8),
            info: Data("ed25519-seed".utf8),
            outputByteCount: 32).withUnsafeBytes { Data($0) }
        defer { seed.resetBytes(in: 0..<seed.count) }
        return try MaxIDNodeIdentity(seed: seed)
    }

    private static func crockford(_ text: String, count: Int) throws -> Data {
        var out = Data()
        var buffer: UInt32 = 0
        var bits = 0
        for var byte in text.utf8 {
            if byte == UInt8(ascii: "I") || byte == UInt8(ascii: "L") { byte = UInt8(ascii: "1") }
            if byte == UInt8(ascii: "O") { byte = UInt8(ascii: "0") }
            guard let value = alphabet.firstIndex(of: byte) else { throw MaxIDNodeEnrollmentError.malformed }
            buffer = ((buffer << 5) | UInt32(value)) & 0xFFFF
            bits += 5
            if bits >= 8 {
                bits -= 8
                guard out.count < count else { throw MaxIDNodeEnrollmentError.malformed }
                out.append(UInt8((buffer >> UInt32(bits)) & 0xFF))
            }
        }
        guard out.count == count else { throw MaxIDNodeEnrollmentError.malformed }
        return out
    }
}

struct MaxIDSASNewDevice {
    let requestID: String
    let start: MaxIDCanonicalJSON
    let commit: String
    private let ephemeral: Curve25519.KeyAgreement.PrivateKey

    init(start: MaxIDCanonicalJSON, requestID: String, ephemeral: Curve25519.KeyAgreement.PrivateKey = .init()) {
        self.requestID = requestID
        self.start = start
        self.ephemeral = ephemeral
        self.commit = MaxIDNodeIdentity.hex(SHA256.hash(
            data: ephemeral.publicKey.rawRepresentation + start.encoded))
    }

    var startData: MaxIDCanonicalJSON {
        guard case var .object(fields) = self.start else { return self.start }
        fields["request_id"] = nil
        fields["commit"] = .string(self.commit)
        return .object(fields)
    }

    var ephemeralPublicHex: String {
        MaxIDNodeIdentity.hex(self.ephemeral.publicKey.rawRepresentation)
    }

    func accepted(ephemeralE: String, devicePubE: String) throws -> Accepted {
        let raw = try MaxIDNodeIdentity.unhex(ephemeralE)
        let peer = try Curve25519.KeyAgreement.PublicKey(rawRepresentation: raw)
        let shared = try self.ephemeral.sharedSecretFromKeyAgreement(with: peer).withUnsafeBytes { Data($0) }
        let transcript = Data(SHA256.hash(data: MaxIDCanonicalJSON.object([
            "start": self.start,
            "commit": .string(self.commit),
            "eph_e": .string(MaxIDNodeIdentity.hex(raw)),
            "eph_n": .string(self.ephemeralPublicHex),
            "device_pub_e": .string(devicePubE),
        ]).encoded))
        return Accepted(sharedSecret: shared, transcript: transcript)
    }

    struct Accepted {
        let sharedSecret: Data
        let transcript: Data

        var code: String {
            let bytes = Self.derive(self.sharedSecret, info: "max/sas/v1", transcript: self.transcript, count: 4)
            let value = bytes.withUnsafeBytes { $0.loadUnaligned(as: UInt32.self).bigEndian }
            return String(format: "%06u", value % 1_000_000)
        }

        func open(nonce: String, ciphertext: String) -> MaxIDCanonicalJSON? {
            guard let nonceBytes = Self.unhexAny(nonce), let sealed = Self.unhexAny(ciphertext), sealed.count >= 16,
                  let box = try? AES.GCM.SealedBox(
                      nonce: AES.GCM.Nonce(data: nonceBytes),
                      ciphertext: sealed.dropLast(16),
                      tag: sealed.suffix(16))
            else { return nil }
            let key = SymmetricKey(data: Self.derive(
                self.sharedSecret, info: "max/sas-mac/v1", transcript: self.transcript, count: 32))
            guard let plain = try? AES.GCM.open(box, using: key) else { return nil }
            return try? MaxIDCanonicalJSON.parse(plain)
        }

        private static func derive(_ secret: Data, info: String, transcript: Data, count: Int) -> Data {
            HKDF<SHA256>.deriveKey(
                inputKeyMaterial: SymmetricKey(data: secret),
                salt: Data(),
                info: Data((info + MaxIDNodeIdentity.hex(transcript)).utf8),
                outputByteCount: count).withUnsafeBytes { Data($0) }
        }

        private static func unhexAny(_ text: String) -> Data? {
            guard text.count.isMultiple(of: 2), text.count <= 131_072,
                  MaxIDNodeEnrollmentLink.matches(text, "^[0-9a-f]*$") else { return nil }
            var result = Data(capacity: text.count / 2)
            var index = text.startIndex
            while index < text.endIndex {
                let next = text.index(index, offsetBy: 2)
                guard let byte = UInt8(text[index..<next], radix: 16) else { return nil }
                result.append(byte)
                index = next
            }
            return result
        }
    }
}
