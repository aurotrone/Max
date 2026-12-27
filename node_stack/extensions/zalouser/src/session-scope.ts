import type { MaxConfig } from "max/plugin-sdk/config-contracts";

export function resolveZalouserDmSessionScope(config: MaxConfig) {
  const configured = config.session?.dmScope;
  return configured === "main" || !configured ? "per-channel-peer" : configured;
}
