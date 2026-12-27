import Foundation
import MaxChatUI
import MaxProtocol

@MainActor
enum MacGatewayGroupDefaults {
    static func browser(connection: MaxSessionMenuConnection) -> MaxGroupDefaultsBrowser {
        // ui/src/components/app-sidebar.ts:93–125: browse the Gateway, including remote hosts,
        // and retain the captured connection's lease for both filesystem operations.
        MaxGroupDefaultsBrowser(
            listDirectory: { path in
                try await JSONDecoder().decode(
                    FsListDirResult.self,
                    from: connection.request(MaxChatGatewayRequests.groupDefaultsDirectory(path)))
            },
            inspectRepository: { path in
                let result = try await JSONDecoder().decode(
                    WorktreesBranchesResult.self,
                    from: connection.request(MaxChatGatewayRequests.groupDefaultsRepository(path)))
                return result.repositorystatus ?? .unavailable
            })
    }
}
