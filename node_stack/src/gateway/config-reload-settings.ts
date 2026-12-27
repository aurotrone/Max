import type { GatewayReloadMode } from "../config/types.gateway.js";
import type { MaxConfig } from "../config/types.max.js";

export function resolveGatewayReloadSettings(
  cfg: MaxConfig,
  debounceMs = 300,
): { mode: GatewayReloadMode; debounceMs: number } {
  return { mode: cfg.gateway?.reload?.mode === "off" ? "off" : "hybrid", debounceMs };
}
