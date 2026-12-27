import type { MaxStateDatabaseOptions } from "../state/max-state-db-contract.js";
import { loadExecApprovalsReadOnlyAsync } from "./exec-approvals-store.js";
import type { McpToolGrant } from "./exec-approvals.types.js";

export type { McpToolGrant } from "./exec-approvals.types.js";

export async function loadMcpToolGrants(
  agentId: string,
  options?: Pick<MaxStateDatabaseOptions, "path" | "env">,
): Promise<readonly McpToolGrant[]> {
  return agentId === "*"
    ? []
    : ((await loadExecApprovalsReadOnlyAsync(options)).agents?.[agentId]?.mcpTools ?? []);
}
