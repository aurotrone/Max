import type { MaxConfig } from "max/plugin-sdk/config-contracts";
import { resolveOptionalIntegerOption } from "max/plugin-sdk/number-runtime";
import { readRuntimeConfig as getRuntimeConfig } from "max/plugin-sdk/runtime-config-snapshot";

export function resolveRuntimeImageSanitization(
  getConfig: () => MaxConfig = getRuntimeConfig,
): { maxDimensionPx: number } | undefined {
  const maxDimensionPx = resolveOptionalIntegerOption(
    getConfig().agents?.defaults?.imageMaxDimensionPx,
    { min: 1 },
  );
  if (maxDimensionPx === undefined) {
    return undefined;
  }
  return { maxDimensionPx };
}
