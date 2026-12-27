import type { MaxConfig } from "max/plugin-sdk/config-contracts";
import { applyAuthProfileConfig } from "max/plugin-sdk/provider-auth-api-key";
import { uniqueStrings } from "max/plugin-sdk/string-coerce-runtime";
import { writeQaAuthProfiles } from "./auth-store.js";

const QA_MOCK_AUTH_PROVIDERS = ["openai", "anthropic"] as const;

const QA_MOCK_AUTH_AGENT_IDS = ["main", "qa"] as const;

export function buildQaMockProfileId(provider: string): string {
  return `qa-mock-${provider}`;
}

export function applyQaMockAuthProfileConfig(params: {
  cfg: MaxConfig;
  providers?: readonly string[];
}): MaxConfig {
  let next = params.cfg;
  for (const provider of uniqueStrings(params.providers ?? QA_MOCK_AUTH_PROVIDERS)) {
    next = applyAuthProfileConfig(next, {
      profileId: buildQaMockProfileId(provider),
      provider,
      mode: "api_key",
      displayName: `QA mock ${provider} credential`,
    });
  }
  return next;
}

export async function stageQaMockAuthProfiles(params: {
  cfg: MaxConfig;
  stateDir: string;
  agentIds?: readonly string[];
  providers?: readonly string[];
}): Promise<MaxConfig> {
  const agentIds = uniqueStrings(params.agentIds ?? QA_MOCK_AUTH_AGENT_IDS);
  const providers = uniqueStrings(params.providers ?? QA_MOCK_AUTH_PROVIDERS);
  for (const agentId of agentIds) {
    await writeQaAuthProfiles({
      agentId,
      profiles: Object.fromEntries(
        providers.map((provider) => [
          buildQaMockProfileId(provider),
          {
            type: "api_key",
            provider,
            key: "qa-mock-not-a-real-key",
            displayName: `QA mock ${provider} credential`,
          },
        ]),
      ),
      stateDir: params.stateDir,
    });
  }
  return applyQaMockAuthProfileConfig({ cfg: params.cfg, providers });
}
