import { isTruthyEnvValue } from "../infra/env.js";

export type GatewaySidecarStartupMode = "start" | "defer";

export function isChannelStartupSuppressedByEnvironment(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return (
    isTruthyEnvValue(env.MAX_SKIP_CHANNELS) || isTruthyEnvValue(env.MAX_SKIP_PROVIDERS)
  );
}
