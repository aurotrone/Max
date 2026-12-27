import Foundation
import MaxChatUI

extension LocalFixtureChatTransport {
    var supportsSlashCommandCatalog: Bool {
        ProcessInfo.processInfo.arguments.contains("--max-slash-catalog-fixture")
    }

    func listCommands(sessionKey _: String) async throws -> [MaxChatCommandChoice] {
        let commands = ["help", "commands", "tools", "skill", "dashboard", "status", "context", "new", "reset", "stop"]
        return commands.map { name in
            MaxChatCommandChoice(
                id: name,
                name: name,
                textAliases: ["/\(name)"],
                description: "Show \(name)",
                source: .command,
                acceptsArgs: true)
        } + (1...24).map { index in
            let name = "report-\(index)"
            return MaxChatCommandChoice(
                id: name,
                name: name,
                textAliases: ["/\(name)"],
                description: "Prepare report \(index)",
                source: .skill,
                acceptsArgs: true)
        }
    }

    var supportsComposerCapabilities: Bool {
        true
    }

    func loadComposerCapabilityCatalog(
        sessionKey _: String,
        agentID _: String?,
        isLocalDraft _: Bool) async -> MaxChatComposerCapabilityCatalog
    {
        let args = ProcessInfo.processInfo.arguments
        if args.contains("--max-add-slow-catalog") { try? await Task.sleep(for: .seconds(12)) }
        if args.contains("--max-add-empty-catalog") {
            return MaxChatComposerCapabilityCatalog(
                sessionSettingsAvailable: true, skillsAvailable: true, connectorsAvailable: true)
        }
        return MaxChatComposerCapabilityCatalog(
            sessionSettingsAvailable: true,
            modelMutationAvailable: ScreenshotFixtureMode.modelSignInScenario != "read-only",
            effortMutationAvailable: true,
            verboseMutationAvailable: true,
            webSearchBaseEnabled: true,
            webSearchAvailable: true,
            skills: [
                MaxChatComposerSkill(
                    key: "autoreview",
                    name: "Auto Review",
                    description: "Review a change before it lands.",
                    baseEnabled: true,
                    missingDependencies: false,
                    blocked: false),
                MaxChatComposerSkill(
                    key: "release",
                    name: "Release Max",
                    description: "Cut, check, and publish a release.",
                    baseEnabled: true,
                    missingDependencies: false,
                    blocked: false),
                MaxChatComposerSkill(
                    key: "disabled-fixture",
                    name: "Disabled Skill",
                    baseEnabled: false,
                    missingDependencies: false,
                    blocked: false),
            ],
            connectors: [
                MaxChatComposerConnector(
                    name: "GitHub",
                    baseEnabled: true,
                    tools: [
                        MaxChatComposerTool(
                            name: "search_code",
                            label: "Search code",
                            description: "Find code across the repositories you can read."),
                        MaxChatComposerTool(
                            name: "create_issue",
                            label: "Create issue",
                            description: "Open an issue with a title and a body."),
                    ],
                    status: .toolsListed),
                MaxChatComposerConnector(
                    name: "Linear",
                    baseEnabled: true,
                    tools: [
                        MaxChatComposerTool(name: "search_issues", label: "Search issues"),
                    ],
                    status: .toolsListed),
            ],
            skillsAvailable: true,
            connectorsAvailable: true,
            toolAccessAvailable: true,
            permissionMutationAvailable: true,
            toolOverrideMutationAvailable: true,
            canSelectFullPermission: true)
    }
}
