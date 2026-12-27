import { collectConfigRuntimeEnvVars } from "./env-vars.js";
import type { MaxConfig } from "./types.js";

export const GATEWAY_CONFIG_SELECTION_ENV_KEYS: ReadonlySet<string> = new Set([
  "ANDROID_DATA",
  "HOME",
  "HOMEDRIVE",
  "HOMEPATH",
  "MAX_AGENT_DIR",
  "MAX_CONFIG_PATH",
  "MAX_HOME",
  "MAX_INCLUDE_ROOTS",
  "MAX_CONFIG_READONLY",
  "MAX_NIX_MODE",
  "MAX_OAUTH_DIR",
  "MAX_PACKAGE_DIR",
  "MAX_PROFILE",
  "MAX_STATE_DIR",
  "MAX_WORKSPACE_DIR",
  "PI_CODING_AGENT_DIR",
  "PREFIX",
  "USERPROFILE",
]);

export function assertGatewayConfigEnvSelectionUnchanged(
  previousConfig: MaxConfig,
  nextConfig: MaxConfig,
): void {
  const normalize = (config: MaxConfig) =>
    new Map(
      Object.entries(collectConfigRuntimeEnvVars(config)).map(([key, value]) => [
        key.toUpperCase(),
        value,
      ]),
    );
  const previous = normalize(previousConfig);
  const next = normalize(nextConfig);
  for (const key of GATEWAY_CONFIG_SELECTION_ENV_KEYS) {
    if (previous.get(key) !== next.get(key)) {
      throw new Error(
        `Config env cannot change process-stable Gateway selector ${key} during reload. Restart with the target environment instead.`,
      );
    }
  }
}
