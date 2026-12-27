import { getRuntimeConfigSnapshot } from "../../config/runtime-snapshot.js";
import type { MaxConfig } from "../../config/types.max.js";
import { parseSecretRef } from "../../config/types.secrets.js";

function hasConfiguredSkillApiKeyRef(config?: MaxConfig): boolean {
  return Object.values(config?.skills?.entries ?? {}).some(
    (skillConfig) => parseSecretRef(skillConfig.apiKey) !== null,
  );
}

export function resolveSkillRuntimeConfig(config?: MaxConfig): MaxConfig | undefined {
  const runtimeConfig = getRuntimeConfigSnapshot();
  if (!runtimeConfig) {
    return config;
  }
  if (!config) {
    return runtimeConfig;
  }
  const runtimeHasRawSkillSecretRefs = hasConfiguredSkillApiKeyRef(runtimeConfig);
  const configHasRawSkillSecretRefs = hasConfiguredSkillApiKeyRef(config);
  if (runtimeHasRawSkillSecretRefs && !configHasRawSkillSecretRefs) {
    return config;
  }
  return runtimeConfig;
}
