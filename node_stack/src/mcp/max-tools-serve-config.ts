import { normalizeCsvOrLooseStringList } from "@max/normalization-core/string-normalization";
import type { SystemAgentToolOptions } from "../agents/tools/system-agent-tool.js";
import { resolveMaxPackageRootSync } from "../infra/max-root.js";
import { resolvePackageRuntimeProcessEntrypointUrl } from "../infra/runtime-process-package-url.js";
import { resolveRuntimeWorkerArgv } from "../infra/runtime-worker-url.js";
import type { BundleMcpConfig } from "../plugins/bundle-mcp.types.js";

export const MAX_TOOLS_MCP_TOOLS_ENV = "MAX_TOOLS_MCP_TOOLS";
export const MAX_TOOLS_MCP_SYSTEM_AGENT_SURFACE_ENV =
  "MAX_TOOLS_MCP_SYSTEM_AGENT_SURFACE";
export const MAX_TOOLS_MCP_SYSTEM_AGENT_APPROVAL_ARMED_ENV =
  "MAX_TOOLS_MCP_SYSTEM_AGENT_APPROVAL_ARMED";
export const MAX_TOOLS_MCP_SYSTEM_AGENT_PROPOSAL_ENV =
  "MAX_TOOLS_MCP_SYSTEM_AGENT_PROPOSAL";
const APPROVAL_ARMED_OPERATOR_ONLY_VALUE = "operator-only";

const MAX_TOOLS_MCP_TOOL_IDS = ["cron", "max"] as const;
export type MaxToolsMcpToolId = (typeof MAX_TOOLS_MCP_TOOL_IDS)[number];

function isMaxToolsMcpToolId(value: string): value is MaxToolsMcpToolId {
  return (MAX_TOOLS_MCP_TOOL_IDS as readonly string[]).includes(value);
}

export function resolveMaxToolsMcpToolSelection(
  env: NodeJS.ProcessEnv = process.env,
): MaxToolsMcpToolId[] {
  const raw = env[MAX_TOOLS_MCP_TOOLS_ENV]?.trim();
  if (!raw) {
    return ["cron"];
  }
  const entries = normalizeCsvOrLooseStringList(raw);
  const selection = entries.filter(isMaxToolsMcpToolId);
  if (selection.length === 0 || selection.length !== entries.length) {
    throw new Error(
      `${MAX_TOOLS_MCP_TOOLS_ENV} must be a comma list of: ${MAX_TOOLS_MCP_TOOL_IDS.join(", ")}`,
    );
  }
  return selection;
}

export function resolveMaxToolsMcpSystemAgentSurface(
  env: NodeJS.ProcessEnv = process.env,
): SystemAgentToolOptions["surface"] {
  const raw = env[MAX_TOOLS_MCP_SYSTEM_AGENT_SURFACE_ENV]?.trim();
  if (!raw || raw === "cli") {
    return "cli";
  }
  if (raw === "gateway") {
    return "gateway";
  }
  throw new Error(`${MAX_TOOLS_MCP_SYSTEM_AGENT_SURFACE_ENV} must be "cli" or "gateway"`);
}

export function resolveMaxToolsMcpSystemAgentApproval(env: NodeJS.ProcessEnv = process.env): {
  approvalArmed: boolean;
  proposalRef: { current?: string };
  operatorApprovalOnly?: boolean;
} {
  const pendingProposal = env[MAX_TOOLS_MCP_SYSTEM_AGENT_PROPOSAL_ENV]?.trim();
  const armedValue = env[MAX_TOOLS_MCP_SYSTEM_AGENT_APPROVAL_ARMED_ENV]?.trim();
  return {
    approvalArmed: armedValue === "1",
    proposalRef: pendingProposal ? { current: pendingProposal } : {},
    ...(armedValue === APPROVAL_ARMED_OPERATOR_ONLY_VALUE ? { operatorApprovalOnly: true } : {}),
  };
}

function resolveMaxToolsServeCommand(): { command: string; args: string[] } {
  const packageRoot = resolveMaxPackageRootSync({
    argv1: process.argv[1],
    moduleUrl: import.meta.url,
    cwd: process.cwd(),
  });
  if (!packageRoot) {
    throw new Error("max-tools MCP: could not resolve the Max package root");
  }
  return {
    command: process.execPath,
    args: resolveRuntimeWorkerArgv(
      resolvePackageRuntimeProcessEntrypointUrl("maxToolsServe", packageRoot),
    ),
  };
}

export function buildSystemAgentToolsMcpServerConfig(
  options: SystemAgentToolOptions,
): BundleMcpConfig {
  const entry = resolveMaxToolsServeCommand();
  const pendingProposal = options.proposalRef?.current;
  return {
    mcpServers: {
      max: {
        command: entry.command,
        args: options.agentId
          ? [...entry.args, "--max-agent-id", options.agentId]
          : entry.args,
        env: {
          [MAX_TOOLS_MCP_TOOLS_ENV]: "max" satisfies MaxToolsMcpToolId,
          [MAX_TOOLS_MCP_SYSTEM_AGENT_SURFACE_ENV]: options.surface,
          ...(options.operatorApprovalOnly === true
            ? {
                [MAX_TOOLS_MCP_SYSTEM_AGENT_APPROVAL_ARMED_ENV]:
                  APPROVAL_ARMED_OPERATOR_ONLY_VALUE,
              }
            : options.approvalArmed === true
              ? { [MAX_TOOLS_MCP_SYSTEM_AGENT_APPROVAL_ARMED_ENV]: "1" }
              : {}),
          ...(pendingProposal
            ? { [MAX_TOOLS_MCP_SYSTEM_AGENT_PROPOSAL_ENV]: pendingProposal }
            : {}),
        },
      },
    },
  };
}
