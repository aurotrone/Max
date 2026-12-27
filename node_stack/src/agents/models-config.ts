import { captureRuntimeConfigAsyncReader } from "../config/io.runtime.js";
import type { MaxConfig } from "../config/types.max.js";
import { ensureMaxModelsJsonWithInput as ensureModelsJson } from "./models-config.core.js";

export async function ensureMaxModelsJson(
  config?: MaxConfig,
  agentDirOverride?: string,
  options: Parameters<typeof ensureModelsJson>[2] = {},
): ReturnType<typeof ensureModelsJson> {
  return ensureModelsJson(
    config ?? captureRuntimeConfigAsyncReader({ capture: true }),
    agentDirOverride,
    options,
  );
}
