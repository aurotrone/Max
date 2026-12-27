import type { MaxConfig } from "../config/types.max.js";
import { resolveSetupSecretInputString } from "./setup.secret-input.js";
import type { GatewayWizardSettings } from "./setup.types.js";

export function gatewayAuthUsesLocalPassword(authMode: GatewayWizardSettings["authMode"]): boolean {
  return authMode === "password" || authMode === "trusted-proxy";
}

export async function resolveGatewayLocalPassword(params: {
  nextConfig: MaxConfig;
  env: NodeJS.ProcessEnv;
}): Promise<string> {
  return (
    (await resolveSetupSecretInputString({
      config: params.nextConfig,
      value: params.nextConfig.gateway?.auth?.password,
      path: "gateway.auth.password",
      env: params.env,
    })) ??
    params.env.MAX_GATEWAY_PASSWORD?.trim() ??
    ""
  );
}
