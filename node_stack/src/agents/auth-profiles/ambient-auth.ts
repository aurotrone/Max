import { findNormalizedProviderValue } from "@max/model-catalog-core/provider-id";
import type { MaxConfig } from "../../config/types.max.js";
import {
  type ProviderAuthAliasLookupParams,
  resolveProviderIdForAuth,
} from "../provider-auth-aliases.js";
import type { AuthProfileCredential } from "./types.js";

export function isAmbientCredentialAllowedByProviderAuthPin(params: {
  config?: MaxConfig;
  authAliasLookupParams?: Omit<ProviderAuthAliasLookupParams, "config">;
  provider: string;
  type: AuthProfileCredential["type"];
}): boolean {
  const providers = params.config?.models?.providers;
  const direct = findNormalizedProviderValue(providers, params.provider);
  const providerAuthKey = resolveProviderIdForAuth(params.provider, {
    config: params.config,
    ...params.authAliasLookupParams,
  });
  const auth = direct?.auth ?? findNormalizedProviderValue(providers, providerAuthKey)?.auth;
  return (
    auth === undefined ||
    (auth === "api-key" && params.type === "api_key") ||
    (auth === "oauth" && (params.type === "oauth" || params.type === "token")) ||
    (auth === "token" && params.type === "token")
  );
}
