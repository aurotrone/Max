import type { SessionEntry } from "../../config/sessions/types.js";
import type { MaxConfig } from "../../config/types.max.js";
import { createModelSelectionState } from "./model-selection.js";

export function createInitialState(
  cfg: MaxConfig,
  provider: string,
  model: string,
  options: Partial<Parameters<typeof createModelSelectionState>[0]>,
) {
  return createModelSelectionState({
    agentId: "main",
    cfg,
    agentCfg: cfg.agents?.defaults,
    defaultProvider: provider,
    defaultModel: model,
    provider,
    model,
    hasModelDirective: false,
    ...options,
  });
}

export const makeEntry = (overrides: Partial<SessionEntry> = {}): SessionEntry => ({
  sessionId: "session-id",
  updatedAt: Date.now(),
  delivery: { kind: "none" },
  ...overrides,
});
