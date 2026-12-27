import type { ModelProviderConfig } from "../config/types.js";
import type { MaxConfig } from "../config/types.max.js";

export type ProviderNormalizeConfigContext = {
  provider: string;
  providerConfig: ModelProviderConfig;
};

export type ProviderResolveConfigApiKeyContext = {
  provider: string;
  env: NodeJS.ProcessEnv;
};

export type ProviderApplyConfigDefaultsContext = {
  provider: string;
  config: MaxConfig;
  env: NodeJS.ProcessEnv;
};
