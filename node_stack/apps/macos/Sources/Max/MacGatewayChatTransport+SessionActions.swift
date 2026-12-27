import Foundation
import MaxChatUI

extension MacGatewayChatTransport {
    func loadAgents(onUpdate: @escaping MaxChatAgentCatalogUpdate) async throws {
        // The window's first catalog load can precede its event subscription connecting.
        let serverLease = try await self.connection.acquireServerLease()
        try await self.requireCurrentOutboxGateway()
        try await self.loadAgents(ifCurrentServerLease: serverLease, onUpdate: onUpdate)
    }

    private func loadAgents(
        ifCurrentServerLease serverLease: GatewayConnection.ServerLease,
        onUpdate: MaxChatAgentCatalogUpdate) async throws
    {
        try await MaxChatAgentsListResponse.load(
            request: self.leasedRequest(serverLease),
            isCurrent: { await self.connection.isCurrentServerLease(serverLease) },
            onUpdate: onUpdate)
    }

    func createSession(
        key: String,
        label: String?,
        agentID: String?,
        parentSessionKey: String?,
        worktree: Bool?,
        worktreeBaseRef: String?) async throws -> MaxChatCreateSessionResponse
    {
        guard let lease = await self.acquireNewSessionRouteLease() else {
            throw MaxChatTransportSendError.notDispatched
        }
        return try await lease.createSession(
            key: key,
            label: label,
            agentID: agentID,
            parentSessionKey: parentSessionKey,
            worktree: worktree,
            worktreeBaseRef: worktreeBaseRef)
    }

    func acquireNewSessionRouteLease() async -> MaxChatNewSessionRouteLease? {
        guard let serverLease = await self.connection.captureServerLease() else { return nil }
        guard await self.currentOutboxGatewayMatchesConnection() else { return nil }
        let request = self.leasedRequest(serverLease)
        return MaxChatNewSessionRouteLease(
            loadAgents: { onUpdate in
                try await self.loadAgents(ifCurrentServerLease: serverLease, onUpdate: onUpdate)
            },
            createSession: { key, label, explicitAgentID, parentSessionKey, worktree, worktreeBaseRef in
                let agentID = explicitAgentID
                    ?? MaxChatSessionKey.agentID(from: key)
                    ?? parentSessionKey.flatMap { MaxChatSessionKey.agentID(from: $0) }
                let createRequest = MaxChatGatewayRequests.createSession(
                    key: key,
                    agentID: agentID,
                    label: label,
                    parentSessionKey: parentSessionKey,
                    worktree: worktree,
                    worktreeBaseRef: worktreeBaseRef)
                let data = try await request(createRequest)
                return try JSONDecoder().decode(MaxChatCreateSessionResponse.self, from: data)
            })
    }

    func acquireSessionGroupsRouteLease() async -> MaxChatSessionGroupsRouteLease? {
        guard let serverLease = await self.connection.captureServerLease() else { return nil }
        guard await self.currentOutboxGatewayMatchesConnection() else { return nil }
        let request = self.leasedRequest(serverLease)
        return MaxChatSessionGroupsRouteLease(
            listGroups: {
                let data = try await request(MaxChatGatewayRequests.sessionGroupsList())
                return try JSONDecoder().decode(MaxChatSessionGroupsResponse.self, from: data)
            },
            putGroups: { names in
                let data = try await request(MaxChatGatewayRequests.sessionGroupsPut(names: names))
                return try JSONDecoder().decode(MaxChatSessionGroupsMutationResponse.self, from: data)
            },
            renameGroup: { name, to in
                let data = try await request(MaxChatGatewayRequests.sessionGroupsRename(name: name, to: to))
                return try JSONDecoder().decode(MaxChatSessionGroupsMutationResponse.self, from: data)
            },
            deleteGroup: { name in
                let data = try await request(MaxChatGatewayRequests.sessionGroupsDelete(name: name))
                return try JSONDecoder().decode(MaxChatSessionGroupsMutationResponse.self, from: data)
            })
    }

    func acquireSessionMutationRouteLease() async -> MaxChatSessionMutationRouteLease? {
        guard let serverLease = await self.connection.captureServerLease() else { return nil }
        guard await self.currentOutboxGatewayMatchesConnection() else { return nil }
        let unreadAckContract = await self.connection.supportsServerCapability(
            .sessionUnreadAckContract,
            ifCurrentServerLease: serverLease)
        let transport = self
        return await MaxChatSessionMutationRouteLease(
            sessionTarget: { transport.sessionTarget(for: $0) },
            unreadAckContract: unreadAckContract,
            allowPinWrites: self.connection.supportsServerCapability(
                .personalSessionPins,
                ifCurrentServerLease: serverLease) == true,
            receivesPatchReceipts: true,
            request: self.leasedRequest(serverLease))
    }

    func requestChatSessionAction(_ request: MaxChatGatewayRequest) async throws -> Data {
        guard let serverLease = await self.connection.captureServerLease() else {
            throw MaxChatTransportSendError.notDispatched
        }
        try await self.requireCurrentOutboxGateway()
        return try await self.connection.request(
            request,
            ifCurrentServerLease: serverLease)
    }

    private func leasedRequest(
        _ serverLease: GatewayConnection.ServerLease)
        -> @Sendable (MaxChatGatewayRequest) async throws -> Data
    {
        { request in
            try await self.connection.request(request, ifCurrentServerLease: serverLease)
        }
    }
}
