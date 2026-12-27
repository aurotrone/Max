import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { resetConfigRuntimeState, setRuntimeConfigSnapshot } from "../config/config.js";
import type { MaxConfig } from "../config/config.js";
import { clearSecretsRuntimeSnapshot } from "../secrets/runtime.js";

export async function withTempConfig(params: {
  cfg: unknown;
  run: () => Promise<void>;
  prefix?: string;
}): Promise<void> {
  const prevConfigPath = process.env.MAX_CONFIG_PATH;

  const testConfig = structuredClone(params.cfg) as MaxConfig;
  const dir = await mkdtemp(path.join(os.tmpdir(), params.prefix ?? "max-test-config-"));
  const configPath = path.join(dir, "max.json");

  process.env.MAX_CONFIG_PATH = configPath;

  try {
    await writeFile(configPath, JSON.stringify(testConfig, null, 2), "utf-8");
    resetConfigRuntimeState();
    clearSecretsRuntimeSnapshot();
    setRuntimeConfigSnapshot(testConfig, testConfig);
    await params.run();
  } finally {
    if (prevConfigPath === undefined) {
      delete process.env.MAX_CONFIG_PATH;
    } else {
      process.env.MAX_CONFIG_PATH = prevConfigPath;
    }
    resetConfigRuntimeState();
    clearSecretsRuntimeSnapshot();
    await rm(dir, { recursive: true, force: true });
  }
}
