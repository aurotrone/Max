import { isMaxMainPromptSurface } from "../plugins/agent-prompt-surface-kind.js";
import type { AgentPromptSurfaceKind } from "../plugins/types.js";
import { isAcpSessionKey, isSubagentSessionKey } from "../routing/session-key.js";

export function buildMaxToolFallbackText(params: { surface: AgentPromptSurfaceKind }): string {
  if (isMaxMainPromptSurface(params.surface)) {
    return "The active runtime provides the available Max tools directly. Use only exposed tools; names are case-sensitive.";
  }

  return "No Max tool list is injected for this runtime prompt surface. Use only tools exposed directly by the active backend.";
}

export function resolveAgentPromptSurfaceForSessionKey(
  sessionKey?: string,
): AgentPromptSurfaceKind {
  if (sessionKey && isAcpSessionKey(sessionKey)) {
    return "acp_backend";
  }
  return sessionKey && isSubagentSessionKey(sessionKey) ? "subagent" : "max_main";
}
