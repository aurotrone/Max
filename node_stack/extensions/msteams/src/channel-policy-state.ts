import { normalizeAccountId } from "max/plugin-sdk/account-id";
import { resolveGlobalMap } from "max/plugin-sdk/global-singleton";
import type { MaxConfig } from "../runtime-api.js";
import { resolveDefaultMSTeamsAccountId } from "./accounts.js";

type MSTeamsPolicyProjection = (config: MaxConfig) => MaxConfig;

const projections = resolveGlobalMap<string, MSTeamsPolicyProjection>(
  Symbol.for("max.msteams.group-tool-policy-projections"),
  "close-and-restart",
);

export function registerMSTeamsToolPolicyProjection(params: {
  accountId: string;
  project: MSTeamsPolicyProjection;
  abortSignal?: AbortSignal;
}): () => void {
  const accountId = normalizeAccountId(params.accountId);
  const dispose = () => {
    params.abortSignal?.removeEventListener("abort", dispose);
    if (projections.get(accountId) === params.project) {
      projections.delete(accountId);
    }
  };
  if (!params.abortSignal?.aborted) {
    projections.set(accountId, params.project);
    params.abortSignal?.addEventListener("abort", dispose, { once: true });
  }
  return dispose;
}

export function resolveMSTeamsToolPolicyProjection(
  config: MaxConfig,
  accountId?: string | null,
): MaxConfig {
  const id = normalizeAccountId(accountId ?? resolveDefaultMSTeamsAccountId(config));
  return projections.get(id)?.(config) ?? config;
}
