import type { MaxConfig } from "../config/types.max.js";

export function createVisitorAccessPluginConfig(
  accountId: string,
  appId: string,
  apiToken: string,
): NonNullable<MaxConfig["plugins"]> {
  return {
    allow: ["visitor-access"],
    slots: { memory: "none" },
    entries: { "visitor-access": { enabled: true, config: { accountId, appId, apiToken } } },
  };
}
