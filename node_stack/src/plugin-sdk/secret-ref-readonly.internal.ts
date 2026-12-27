import type { MaxConfig } from "../config/config.js";
import { isBuiltInDefaultSecretProviderRef } from "../secrets/ref-contract.js";

export function canResolveEnvSecretRefInReadOnlyPath(params: {
  cfg?: MaxConfig;
  provider: string;
  id: string;
}): boolean {
  const providerConfig = params.cfg?.secrets?.providers?.[params.provider];
  if (providerConfig?.source === "env") {
    const allowlist = providerConfig.allowlist;
    return !allowlist || allowlist.includes(params.id);
  }
  return isBuiltInDefaultSecretProviderRef(params.cfg ?? {}, {
    source: "env",
    provider: params.provider,
    id: params.id,
  });
}
