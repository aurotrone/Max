import type { MaxConfig } from "../../config/types.max.js";

export function createFixtureRouteModels(): MaxConfig["models"] {
  return {
    providers: {
      "fixture-route": {
        api: "openai-responses",
        baseUrl: "https://fixture.invalid/v1",
        models: [],
      },
    },
  };
}

export function makeModelFallbackCfg(overrides: Partial<MaxConfig> = {}): MaxConfig {
  return {
    agents: {
      defaults: {
        model: {
          primary: "openai/gpt-4.1-mini",
          fallbacks: ["anthropic/claude-haiku-3-5"],
        },
      },
    },
    ...overrides,
  } as MaxConfig;
}

export function createModelFallbackConfig(primary: string, fallbacks: string[]): MaxConfig {
  return {
    agents: {
      defaults: {
        model: { primary, fallbacks },
      },
    },
  };
}

export function createFixtureProviderModels(baseUrl: string): MaxConfig["models"] {
  return { providers: { fixture: { api: "openai-completions", baseUrl, models: [] } } };
}
