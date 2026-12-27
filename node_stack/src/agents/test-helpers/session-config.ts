import type { MaxConfig } from "../../config/types.max.js";

export function createPerSenderSessionConfig(
  overrides: Partial<NonNullable<MaxConfig["session"]>> = {},
): NonNullable<MaxConfig["session"]> {
  return {
    mainKey: "main",
    scope: "per-sender",
    ...overrides,
  };
}
