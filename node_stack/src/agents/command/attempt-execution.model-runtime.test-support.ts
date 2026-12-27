import type { MaxConfig } from "../../config/types.max.js";

export function createCliRuntimeExecutionProviderMock() {
  return ({
    provider,
    cfg,
    modelId,
  }: {
    provider?: string;
    cfg?: MaxConfig;
    modelId?: string;
  }) => {
    const key = provider && modelId ? `${provider}/${modelId}` : undefined;
    const runtime = key
      ? cfg?.agents?.defaults?.models?.[key]?.agentRuntime?.id?.trim()
      : undefined;
    return runtime || provider;
  };
}
