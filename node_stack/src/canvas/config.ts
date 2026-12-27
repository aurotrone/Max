import { isRecord } from "@max/normalization-core/record-coerce";
import type { MaxConfig } from "../config/types.max.js";
import { isTruthyEnvValue } from "../infra/env.js";

export function isCoreCanvasHostEnabled(config?: MaxConfig): boolean {
  if (isTruthyEnvValue(process.env.MAX_SKIP_CANVAS_HOST)) {
    return false;
  }
  const host = config?.plugins?.entries?.canvas?.config?.host;
  return !isRecord(host) || host.enabled !== false;
}
