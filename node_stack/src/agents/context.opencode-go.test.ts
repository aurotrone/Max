import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolveContextTokens } from "../auto-reply/reply/model-selection-context.js";
import type { MaxConfig } from "../config/types.max.js";
import { refreshContextWindowCache } from "./context.js";
import { resetContextWindowCacheForTest } from "./context.test-support.js";

describe("OpenCode Go context metadata", () => {
  let contextWindowTokens: number | undefined;
  let configuredModels: MaxConfig["models"];

  beforeAll(async () => {
    const cfg: MaxConfig = {
      agents: { defaults: { model: { primary: "opencode-go/deepseek-v4-pro" } } },
      plugins: { allow: ["opencode-go"] },
    };

    await refreshContextWindowCache(cfg);
    contextWindowTokens = resolveContextTokens({
      cfg,
      provider: "opencode-go",
      model: "deepseek-v4-pro",
    });
    configuredModels = cfg.models;
  });

  afterAll(() => {
    resetContextWindowCacheForTest();
  });

  it("warms the provider-owned context window without writing model config", () => {
    expect(contextWindowTokens).toBe(1_000_000);
    expect(configuredModels).toBeUndefined();
  });
});
