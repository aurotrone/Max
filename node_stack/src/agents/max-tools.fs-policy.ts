import type { MaxToolsOptions } from "./max-tools.types.js";
import { resolveEffectiveSessionReadOnly } from "./session-permission-exec-mode.js";
import { subagentAttachmentRootForRun } from "./subagents/subagent-attachment-paths.js";
import { resolveMaxToolsFsPolicy, type ToolFsPolicy } from "./tool-fs-policy.js";

export function resolveCapturedMaxToolsFsPolicy(
  options: Pick<
    MaxToolsOptions,
    | "fsPolicy"
    | "config"
    | "sessionPermissionPolicy"
    | "pluginExecutionAuthority"
    | "runSessionKey"
    | "agentSessionKey"
  >,
  sessionAgentId: string,
): ToolFsPolicy | undefined {
  const participationCeiling = options.pluginExecutionAuthority?.participationCeiling;
  const policy =
    options.fsPolicy ??
    resolveMaxToolsFsPolicy({
      cfg: options.config,
      agentId: sessionAgentId,
      sessionPermissionPolicy: options.sessionPermissionPolicy,
      participationCeiling,
      attachmentReadRoot: subagentAttachmentRootForRun(
        sessionAgentId,
        options.runSessionKey ?? options.agentSessionKey,
      ),
    });
  return policy &&
    resolveEffectiveSessionReadOnly({
      sessionPermissionPolicy: options.sessionPermissionPolicy,
      participationCeiling,
    })
    ? { ...policy, readOnly: true }
    : policy;
}
