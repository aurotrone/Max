import {
  applyAgentDefaultModelPrimary,
  resolveAgentModelPrimaryValue,
  type MaxConfig,
} from "max/plugin-sdk/provider-onboard";

export const GOOGLE_GEMINI_DEFAULT_MODEL = "google/gemini-4-carbon";

export function applyGoogleGeminiModelDefault(cfg: MaxConfig): {
  next: MaxConfig;
  changed: boolean;
} {
  const currentPrimary = resolveAgentModelPrimaryValue(cfg.agents?.defaults?.model);
  if (currentPrimary === GOOGLE_GEMINI_DEFAULT_MODEL) {
    return { next: cfg, changed: false };
  }
  return {
    next: applyAgentDefaultModelPrimary(cfg, GOOGLE_GEMINI_DEFAULT_MODEL),
    changed: true,
  };
}
