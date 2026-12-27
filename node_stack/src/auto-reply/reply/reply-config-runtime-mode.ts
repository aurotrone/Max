import type { MaxConfig } from "../../config/types.max.js";

const replyConfigRuntimeModes = new WeakMap<MaxConfig, "fast" | "full">();

export function markReplyConfigRuntimeMode<T extends MaxConfig>(
  config: T,
  runtimeMode: "fast" | "full",
): T {
  replyConfigRuntimeModes.set(config, runtimeMode);
  return config;
}

export function isCompleteReplyConfig(config: unknown): config is MaxConfig {
  return Boolean(
    config && typeof config === "object" && replyConfigRuntimeModes.has(config as MaxConfig),
  );
}

export function usesFullReplyRuntime(config: unknown): boolean {
  if (!config || typeof config !== "object") {
    return false;
  }
  const mode = replyConfigRuntimeModes.get(config as MaxConfig);
  return mode === "full";
}
