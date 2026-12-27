import { parseProviderModelRef } from "@max/model-catalog-core/model-catalog-refs";
import type { MaxConfig } from "../config/types.max.js";
import { listAgentEntries, resolveAgentConfig } from "./agent-scope-config.js";

export function resolveDecisionModelSetting(config: MaxConfig, agentId?: string) {
  const value =
    (agentId ? resolveAgentConfig(config, agentId)?.decisionModel : undefined) ??
    config.agents?.defaults?.decisionModel;
  return value ? (parseProviderModelRef(value) ?? undefined) : undefined;
}

export function getConfiguredDecisionProviderIds(config: MaxConfig): string[] {
  const refs = [
    config.agents?.defaults?.decisionModel,
    ...listAgentEntries(config).map((entry) => entry.decisionModel),
  ];
  return [
    ...new Set(
      refs.flatMap((ref) => {
        const selection = ref ? parseProviderModelRef(ref) : null;
        return selection ? [selection.provider] : [];
      }),
    ),
  ];
}
