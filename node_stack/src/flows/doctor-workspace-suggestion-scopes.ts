import { listAgentIds, resolveAgentWorkspaceDir } from "../agents/agent-scope.js";
import type { MaxConfig } from "../config/types.max.js";

type DoctorWorkspaceSuggestionScope = {
  agentId: string;
  workspaceDir: string;
  labelAgent: boolean;
};

export function resolveDoctorWorkspaceSuggestionScopes(
  cfg: MaxConfig,
): DoctorWorkspaceSuggestionScope[] {
  const agentIds = listAgentIds(cfg);
  const labelAgent = agentIds.length > 1;
  return agentIds.map((agentId) => ({
    agentId,
    workspaceDir: resolveAgentWorkspaceDir(cfg, agentId),
    labelAgent,
  }));
}
