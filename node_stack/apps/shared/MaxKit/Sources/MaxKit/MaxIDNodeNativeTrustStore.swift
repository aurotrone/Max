import Foundation
import MaxNativeState

public struct MaxIDNodeSavedEnrollment: Sendable {
    public let enrollmentID: UUID
    public let discoveryOrigin: URL
    public let relayURL: URL
    public let serverKey: String
    public let peerKey: String
    public let evidence: Data
}

public actor MaxIDNodeNativeTrustStore: MaxIDNodeTrustStore {
    private let databaseURL: URL
    private let enrollmentID: UUID
    private let assertCurrent: @Sendable () throws -> Void
    private var connection: MaxNativeStateSQLite?
    private var closed = false

    public init(
        databaseURL: URL = URL.applicationSupportDirectory
            .appendingPathComponent("Max/node-enrollment.sqlite"),
        enrollmentID: UUID,
        assertCurrent: @escaping @Sendable () throws -> Void)
    {
        self.databaseURL = databaseURL
        self.enrollmentID = enrollmentID
        self.assertCurrent = assertCurrent
    }

    public func close() {
        self.closed = true
        self.connection = nil
    }

    public func load(hostname: String) throws -> MaxIDNodeTrustState? {
        let database = try database()
        let state = try Self.load(hostname: hostname, database: database)
        try self.checkAuthority()
        return state
    }

    public func savedEnrollment(hostname: String) throws -> MaxIDNodeSavedEnrollment? {
        let database = try database()
        let query = try database.prepare("""
        SELECT enrollment_id, discovery_origin, relay_url, server_key, peer_key, evidence_json
        FROM max_id_node_enrollments WHERE hostname = ? AND enrollment_id = ?
        """)
        try query.bindText(hostname, at: 1)
        try query.bindText(self.enrollmentID.uuidString, at: 2)
        guard try query.step() == .row else { return nil }
        guard let id = try UUID(uuidString: query.requiredText(at: 0, field: "enrollment ID")) else {
            throw MaxNativeStateError("Invalid saved node enrollment identity")
        }
        let record = try MaxIDNodeSavedEnrollment(
            enrollmentID: id,
            discoveryOrigin: MaxIDNodeEnrollmentLink
                .discoveryOrigin(query.requiredText(
                    at: 1,
                    field: "Discovery origin")),
            relayURL: MaxIDNodeEnrollmentLink.routingURL(
                query.requiredText(at: 2, field: "relay URL"),
                originOnly: false),
            serverKey: query.requiredText(at: 3, field: "server key"),
            peerKey: query.requiredText(at: 4, field: "peer key"),
            evidence: Data(query.requiredText(at: 5, field: "evidence")
                .utf8))
        try self.checkAuthority()
        return record
    }

    public func adopt(from source: UUID, hostname: String, peerKey: String) throws {
        let database = try database()
        try database.withImmediateTransaction {
            try self.checkAuthority()
            let query = try database.prepare("""
            INSERT INTO max_id_node_enrollments
              (enrollment_id, discovery_origin, relay_url, server_key, peer_key, evidence_json, hostname)
            SELECT ?, discovery_origin, relay_url, server_key, ?, evidence_json, hostname
              FROM max_id_node_enrollments WHERE hostname = ? AND enrollment_id = ?
            """)
            for (offset, value) in [self.enrollmentID.uuidString, peerKey, hostname, source.uuidString].enumerated() {
                try query.bindText(value, at: Int32(offset + 1))
            }
            _ = try query.step()
            try self.checkAuthority()
        }
    }

    public func observe(hostname: String, state: MaxIDNodeTrustState) throws {
        let database = try database()
        try database.withImmediateTransaction {
            try self.checkAuthority()
            let merged = try MaxIDNodeTrust.mergeObservation(
                state,
                with: Self.load(
                    hostname: hostname,
                    database: database))
            try Self.write(hostname: hostname, state: merged, database: database)
            try self.checkAuthority()
        }
    }

    public func prepareEnrollment(_ request: MaxIDEnrollmentTrustRequest) throws {
        let database = try database()
        try database.withImmediateTransaction {
            try self.checkAuthority()
            guard let replacement = try request.replacement(for: Self.load(
                hostname: request.hostname, database: database)) else { return }
            for table in ["max_id_node_enrollments", "max_id_node_targets"] {
                let delete = try database.prepare("DELETE FROM \(table) WHERE hostname = ?")
                try delete.bindText(request.hostname, at: 1)
                _ = try delete.step()
            }
            try Self.write(hostname: request.hostname, state: replacement, database: database)
            try self.checkAuthority()
        }
    }

    public func commit(_ target: MaxIDNodeTrustTarget) throws {
        let database = try database()
        try database.withImmediateTransaction {
            try self.checkAuthority()
            let current = try Self.load(hostname: target.hostname, database: database)
            try MaxIDNodeTrust.validateCommit(target.state, replacing: current)
            let merged = try MaxIDNodeTrust.mergeObservation(target.state, with: current)
            try Self.write(hostname: target.hostname, state: merged, database: database)
            try self.saveEvidence(
                .init(
                    enrollmentID: self.enrollmentID,
                    discoveryOrigin: target.discoveryOrigin,
                    relayURL: target.relayURL,
                    serverKey: target.serverKey,
                    peerKey: target.peerKey,
                    evidence: target.evidence),
                hostname: target.hostname,
                database: database)
            try self.checkAuthority()
        }
    }

    func saveV2Evidence(_ target: MaxIDNodeSavedEnrollment, hostname: String) throws {
        let database = try database()
        try database.withImmediateTransaction {
            try self.saveEvidence(target, hostname: hostname, database: database)
            try self.checkAuthority()
        }
    }

    private func saveEvidence(
        _ target: MaxIDNodeSavedEnrollment,
        hostname: String,
        database: MaxNativeStateSQLite) throws
    {
        guard let evidence = String(bytes: target.evidence, encoding: .utf8) else {
            throw MaxIDNodeEnrollmentError.malformed
        }
        let query = try database.prepare("""
        INSERT INTO max_id_node_enrollments
          (enrollment_id, discovery_origin, relay_url, server_key, peer_key, evidence_json, hostname)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (hostname, enrollment_id) DO UPDATE SET discovery_origin = excluded.discovery_origin,
          relay_url = excluded.relay_url, server_key = excluded.server_key,
          peer_key = excluded.peer_key, evidence_json = excluded.evidence_json
        """)
        for (offset, value) in [
            self.enrollmentID.uuidString,
            target.discoveryOrigin.absoluteString,
            target.relayURL.absoluteString,
            target.serverKey,
            target.peerKey,
            evidence,
            hostname,
        ].enumerated() {
            try query.bindText(value, at: Int32(offset + 1))
        }
        _ = try query.step()
    }

    private func checkAuthority() throws {
        try Task.checkCancellation()
        guard !self.closed else { throw MaxNativeStateError("Node enrollment store is closed") }
        try self.assertCurrent()
    }

    private func database() throws -> MaxNativeStateSQLite {
        try self.checkAuthority()
        if let connection { return connection }
        let database = try MaxIDNodeStateSchema.open(databaseURL: self.databaseURL)
        try self.checkAuthority()
        connection = database
        return database
    }

    private static func load(
        hostname: String,
        database: MaxNativeStateSQLite) throws -> MaxIDNodeTrustState?
    {
        let query = try database.prepare("""
        SELECT auro_id, root_fingerprint, binding_sequence, snapshot_sequence, snapshot_issued_at,
          snapshot_binding_sequence, snapshot_gateway_key, binding_gateway_key
        FROM max_id_node_targets WHERE hostname = ?
        """)
        try query.bindText(hostname, at: 1)
        guard try query.step() == .row else { return nil }
        return try .init(
            auroID: query.requiredText(at: 0, field: "Auro ID"),
            rootFingerprint: query.requiredText(at: 1, field: "root fingerprint"),
            bindingSequence: query.int64(at: 2),
            snapshotSequence: query.int64(at: 3),
            snapshotIssuedAt: query.int64(at: 4),
            snapshotBindingSequence: query.int64(at: 5),
            snapshotGatewayKey: query.valueType(at: 6) == .null ? nil
                : query.requiredText(at: 6, field: "snapshot Gateway key"),
            bindingGatewayKey: query.valueType(at: 7) == .null ? nil
                : query.requiredText(at: 7, field: "binding Gateway key")).clampedLegacy()
    }

    private static func write(
        hostname: String,
        state: MaxIDNodeTrustState,
        database: MaxNativeStateSQLite) throws
    {
        let query = try database.prepare("""
        INSERT INTO max_id_node_targets
          (hostname, auro_id, root_fingerprint, binding_sequence, snapshot_sequence, snapshot_issued_at,
           snapshot_binding_sequence, snapshot_gateway_key, binding_gateway_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(hostname) DO UPDATE SET binding_sequence = excluded.binding_sequence,
          snapshot_sequence = excluded.snapshot_sequence, snapshot_issued_at = excluded.snapshot_issued_at,
          snapshot_binding_sequence = excluded.snapshot_binding_sequence,
          snapshot_gateway_key = excluded.snapshot_gateway_key,
          binding_gateway_key = excluded.binding_gateway_key
        """)
        try query.bindText(hostname, at: 1)
        try query.bindText(state.auroID, at: 2)
        try query.bindText(state.rootFingerprint, at: 3)
        try query.bindInt64(state.bindingSequence, at: 4)
        try query.bindInt64(state.snapshotSequence, at: 5)
        try query.bindInt64(state.snapshotIssuedAt, at: 6)
        try query.bindInt64(state.snapshotBindingSequence, at: 7)
        if let key = state.snapshotGatewayKey { try query.bindText(key, at: 8) }
        if let key = state.bindingGatewayKey { try query.bindText(key, at: 9) }
        _ = try query.step()
    }
}
