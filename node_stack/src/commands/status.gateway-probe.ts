import type { MaxConfig } from "../config/types.max.js";
import {
  resolveGatewayProbeAuthSafeWithSecretInputs,
  resolveGatewayProbeTarget,
} from "../gateway/probe-auth.js";

export async function resolveGatewayProbeAuthResolution(
  cfg: MaxConfig,
  env: NodeJS.ProcessEnv = process.env,
) {
  const target = resolveGatewayProbeTarget(cfg);
  return resolveGatewayProbeAuthSafeWithSecretInputs({
    cfg,
    mode: target.mode,
    env,
  });
}
