import { setRuntimeConfigSnapshot } from "../../config/runtime-snapshot.js";
import type { MaxConfig } from "../../config/types.max.js";

export function configWithDefaults(
  defaults: NonNullable<NonNullable<MaxConfig["agents"]>["defaults"]>,
): MaxConfig {
  const config = { agents: { defaults } };
  setRuntimeConfigSnapshot(config, config);
  return config;
}
