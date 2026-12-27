import path from "node:path";
import { normalizeModuleId } from "vite/module-runner";

const publications: Record<string, string | symbol> = {
  "extensions/google/vertex-adc.ts": Symbol.for("max.google.vertexAdcTestApi"),
  "src/agents/auth-profiles/mutation-lineage.ts": Symbol.for(
    "max.runtimeAuthSnapshotsTestApi",
  ),
  "src/agents/auth-profiles/usage.ts": Symbol.for("max.authProfileUsageTestApi"),
  "src/agents/bash-process-registry.ts": Symbol.for("max.bashProcessRegistryTestApi"),
  "src/agents/mcp-ui-resource.ts": Symbol.for("max.mcpUiResourceTestApi"),
  "src/agents/prepared-model-runtime.ts": Symbol.for("max.preparedModelRuntimeTestApi"),
  "src/agents/session-suspension.ts": Symbol.for("max.sessionSuspensionTestApi"),
  "src/agents/subagents/registry/subagent-registry.ts": Symbol.for(
    "max.subagentRegistryTestApi",
  ),
  "src/agents/workspace-legacy-state.ts": Symbol.for("max.workspaceLegacyStateTestApi"),
  "src/agents/worktrees/run-lease.ts": Symbol.for("max.worktreeRunLeaseTestApi"),
  "src/auto-reply/usage-bar/template.ts": Symbol.for("max.usageBarTemplateTestApi"),
  "src/cli/gateway-cli/run.ts": Symbol.for("max.gatewayRunTestApi"),
  "src/commands/doctor-auth-migration-receipts.ts": Symbol.for(
    "max.authProfileMigrationReceiptsTestApi",
  ),
  "src/commands/doctor/shared/codex-native-assets.ts": Symbol.for(
    "max.codexNativeAssetsTestApi",
  ),
  "src/commands/doctor/shared/codex-route-session-repair.ts": Symbol.for(
    "max.codexRouteSessionRepairTestApi",
  ),
  "src/cron/service/active-run-cancellation.ts": Symbol.for("max.activeCronTaskRunTestApi"),
  "src/cron/session-reaper.ts": Symbol.for("max.cronSessionReaperTestApi"),
  "src/flows/doctor-health-contributions.ts": Symbol.for(
    "max.doctorHealthContributionsTestApi",
  ),
  "src/infra/exec-approvals-sqlite.ts": Symbol.for("max.execApprovalsStoreTestApi"),
  "src/logging/diagnostic-run-activity.ts": Symbol.for("max.diagnosticRunActivityTestApi"),
  "src/logging/secret-redaction-registry.ts": Symbol.for("max.secretRedactionRegistryTestApi"),
  "src/node-host/plugin-node-host.ts": Symbol.for("max.nodeHostPluginTestApi"),
  "src/plugins/memory-runtime.ts": Symbol.for("max.memoryRuntimeTestApi"),
  "src/sessions/session-controller.stop.ts": Symbol.for("max.sessionControllerTestApi"),
  "src/sessions/session-controller.storage.ts": Symbol.for("max.sessionControllerTestApi"),
  "src/sessions/session-upstream-monitor.ts": Symbol.for("max.sessionUpstreamMonitorTestApi"),
  "src/skills/runtime/remote-skills.ts": Symbol.for("max.remoteNodeSkillsTestApi"),
  "src/talk/client-voice-session.ts": Symbol.for("max.clientVoiceSessionTestApi"),
};

export const repositoryTestApiPublications: ReadonlyMap<string, string | symbol> = new Map(
  Object.entries(publications).map(([source, key]) => [
    normalizeModuleId(path.resolve(import.meta.dirname, "..", source)),
    key,
  ]),
);
