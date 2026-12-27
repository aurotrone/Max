import type { MaxConfig } from "../../config/types.max.js";

export function fixedStoreOwnershipConfig(storePath: string, owned = true): MaxConfig {
  return {
    session: { scope: "global", store: storePath },
    agents: {
      ownership: "explicit",
      ...(owned ? { defaults: { sessionStore: { agentId: "ops" } } } : {}),
      entries: { ops: {}, research: {} },
    },
  };
}
