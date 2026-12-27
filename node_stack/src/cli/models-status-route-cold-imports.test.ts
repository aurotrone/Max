import "../test-utils/prepare-compiled-subprocesses.js";
import fs from "node:fs";
import path from "node:path";
import { afterAll, expect, it, vi } from "vitest";
import { useAutoCleanupTempDirTracker } from "../../test/helpers/temp-dir.js";
import type { MaxConfig } from "../config/types.max.js";
import {
  createColdPluginConfig,
  createColdPluginFixture,
  isColdPluginRuntimeLoaded,
} from "../plugins/test-helpers/cold-plugin-fixtures.js";

const testState = vi.hoisted(() => ({
  config: {} as MaxConfig,
  logs: [] as string[],
}));

vi.mock("./command-execution-startup.js", () => ({
  applyCliExecutionStartupPresentation: vi.fn(async () => {}),
  ensureCliExecutionBootstrap: vi.fn(async () => {}),
}));

vi.mock("../commands/models/load-config.js", () => ({
  loadModelsConfig: vi.fn(async () => testState.config),
}));

vi.mock("../runtime.js", () => ({
  defaultRuntime: {
    error: vi.fn(),
    exit: vi.fn(),
    log: (value: unknown) => testState.logs.push(String(value)),
    writeJson: (value: unknown) => testState.logs.push(JSON.stringify(value)),
    writeStdout: vi.fn(),
  },
  writeRuntimeJson: vi.fn((runtime: { writeJson: (value: unknown) => void }, value: unknown) =>
    runtime.writeJson(value),
  ),
}));

import { tryRouteCli } from "./route.js";

const tempDirs = useAutoCleanupTempDirTracker(afterAll);
afterAll(() => vi.unstubAllEnvs());

it("does not execute an unrelated provider plugin", async () => {
  const tempRoot = tempDirs.make("max-models-status-route-");
  const pluginRoot = path.join(tempRoot, "unrelated-provider");
  fs.mkdirSync(pluginRoot, { recursive: true });
  const fixture = createColdPluginFixture({
    rootDir: pluginRoot,
    pluginId: "unrelated-provider",
    providerId: "unrelated-provider",
  });
  vi.stubEnv("MAX_DISABLE_BUNDLED_PLUGINS", "1");
  vi.stubEnv("MAX_HOME", path.join(tempRoot, "home"));
  vi.stubEnv("MAX_STATE_DIR", path.join(tempRoot, "state"));
  testState.config = {
    agents: {
      defaults: {
        model: { primary: "openai/gpt-5.6-sol" },
        models: { "openai/gpt-5.6-sol": {} },
      },
    },
    ...createColdPluginConfig(pluginRoot, "unrelated-provider"),
  };

  for (const argv of [
    ["node", "max", "models", "status", "--json"],
    ["node", "max", "models", "--json"],
    ["node", "max", "models", "--agent", "main", "--status-json"],
  ]) {
    await expect(tryRouteCli(argv)).resolves.toBe(true);
    const payload = JSON.parse(testState.logs.at(-1) ?? "{}") as { defaultModel?: string };
    expect(payload.defaultModel).toBe("openai/gpt-5.6-sol");
  }
  expect(isColdPluginRuntimeLoaded(fixture)).toBe(false);
});
