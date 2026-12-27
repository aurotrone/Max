import {
  execPolicy,
  type EmbeddedRunAttemptParamsV2,
} from "max/plugin-sdk/agent-harness-runtime";
import { resolveAgentConfig } from "max/plugin-sdk/agent-scope-runtime";
import type { MaxConfig } from "max/plugin-sdk/config-contracts";
import {
  resolveExecApprovalsFromFile,
  type ExecApprovalsFile,
} from "max/plugin-sdk/exec-approvals-runtime";
import type {
  MaxExecApprovalFloorsForCodexAppServer,
  MaxExecMode,
  MaxExecPolicyForCodexAppServer,
} from "./config-contracts.js";
import { readExecAsk, readExecSecurity, readRecord } from "./config-utils.js";

export function resolveMaxExecPolicyForCodexAppServer(params: {
  permissionMode?: EmbeddedRunAttemptParamsV2["permissionMode"];
  execOverrides?: {
    mode?: unknown;
    security?: unknown;
    ask?: unknown;
  };
  approvals?: ExecApprovalsFile;
  config?: MaxConfig;
  agentId?: string;
}): MaxExecPolicyForCodexAppServer {
  if (params.permissionMode === "full") {
    return resolveMaxExecPolicy({ mode: "full" });
  }
  const globalExec = readRecord(params.config?.tools?.exec);
  const globalPolicy = applyMaxExecPolicyLayer(
    resolveMaxExecPolicy({ mode: "full" }, false),
    globalExec,
  );
  const agentId = params.agentId?.trim();
  const agentExec = agentId
    ? readRecord(resolveAgentConfig(params.config ?? {}, agentId)?.tools?.exec)
    : undefined;
  const basePolicy = applyMaxExecPolicyLayer(globalPolicy, agentExec);
  const overridePolicy = applyMaxExecPolicyLayer(basePolicy, params.execOverrides);
  const approvalFloors = params.approvals
    ? resolveExecApprovalsFromFile({
        file: params.approvals,
        agentId: params.agentId,
        overrides: { security: overridePolicy.security, ask: overridePolicy.ask },
      }).agent
    : undefined;
  if (!approvalFloors) {
    return overridePolicy;
  }
  const nextSecurity = approvalFloors.security
    ? execPolicy.minSecurity(overridePolicy.security, approvalFloors.security)
    : overridePolicy.security;
  const nextAsk = approvalFloors.ask
    ? execPolicy.maxAsk(overridePolicy.ask, approvalFloors.ask)
    : overridePolicy.ask;
  if (nextSecurity === overridePolicy.security && nextAsk === overridePolicy.ask) {
    return overridePolicy;
  }
  return resolveMaxExecPolicy({ security: nextSecurity, ask: nextAsk });
}

function applyMaxExecPolicyLayer(
  base: MaxExecPolicyForCodexAppServer,
  exec?: { mode?: unknown; security?: unknown; ask?: unknown },
): MaxExecPolicyForCodexAppServer {
  if (!exec) {
    return base;
  }
  const mode = readExecMode(exec.mode);
  if (mode !== undefined) {
    return resolveMaxExecPolicy({ mode });
  }
  const security = readExecSecurity(exec.security);
  const ask = readExecAsk(exec.ask);
  if (security === undefined && ask === undefined) {
    return base;
  }
  return resolveMaxExecPolicy({ security: security ?? base.security, ask: ask ?? base.ask });
}

function resolveMaxExecPolicy(
  policy: MaxExecApprovalFloorsForCodexAppServer & { mode?: MaxExecMode },
  touched = true,
): MaxExecPolicyForCodexAppServer {
  const { mode, security, ask } = execPolicy.resolveExecModePolicy({
    mode: policy.mode,
    security: policy.security ?? "full",
    ask: policy.ask ?? "off",
  });
  return { mode, security, ask, touched };
}

function readExecMode(value: unknown): MaxExecMode | undefined {
  return value === "deny" ||
    value === "allowlist" ||
    value === "ask" ||
    value === "auto" ||
    value === "full"
    ? value
    : undefined;
}
