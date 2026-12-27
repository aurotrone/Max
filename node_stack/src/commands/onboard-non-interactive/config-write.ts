import type { MaxConfig } from "../../config/types.max.js";

export async function commitNonInteractiveOnboardConfig(params: {
  nextConfig: MaxConfig;
  baseConfig: MaxConfig;
  baseHash?: string;
  reset?: boolean;
}): Promise<MaxConfig> {
  const { writeWizardConfigFile } = await import("../../wizard/setup.shared.js");
  return (
    await writeWizardConfigFile(params.nextConfig, {
      mergeBase: params.baseConfig,
      allowConfigSizeDrop: params.reset === true,
      ...(params.baseHash !== undefined ? { baseHash: params.baseHash } : {}),
    })
  ).nextConfig;
}
