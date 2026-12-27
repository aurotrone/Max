import { uniqueStrings } from "@max/normalization-core/string-normalization";
import { listKnownChannelEnvVarNames } from "../secrets/channel-env-vars.js";
import { listKnownProviderAuthEnvVarNamesCore } from "../secrets/provider-env-vars.js";
import type { MaxConfig } from "./types.max.js";

const CORE_SHELL_ENV_EXPECTED_KEYS = ["MAX_GATEWAY_TOKEN", "MAX_GATEWAY_PASSWORD"];

export function resolveShellEnvExpectedKeys(
  env: NodeJS.ProcessEnv,
  config?: MaxConfig,
): string[] {
  return uniqueStrings([
    ...listKnownProviderAuthEnvVarNamesCore({ config, env }),
    ...listKnownChannelEnvVarNames({ config, env }),
    ...CORE_SHELL_ENV_EXPECTED_KEYS,
  ]);
}
