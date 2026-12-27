import { isRecord } from "@max/normalization-core/record-coerce";
import { listAgentIds } from "../../../agents/agent-roster.js";
import type { MaxConfig } from "../../../config/types.max.js";

export function resolveChannelAccountBindingRepairInput(cfg: MaxConfig) {
  const agentIds = new Set(listAgentIds(cfg));
  const bindings = cfg.bindings === undefined ? [] : cfg.bindings;
  if (
    agentIds.size < 2 ||
    cfg.plugins?.enabled === false ||
    !Array.isArray(bindings) ||
    !bindings.every(
      (binding) =>
        isRecord(binding) &&
        isRecord(binding.match) &&
        typeof binding.agentId === "string" &&
        binding.agentId.trim().length > 0 &&
        typeof binding.match.channel === "string" &&
        (binding.match.accountId === undefined || typeof binding.match.accountId === "string"),
    )
  ) {
    return undefined;
  }
  return { agentIds, bindings };
}
