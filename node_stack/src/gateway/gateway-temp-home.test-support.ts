import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { captureEnv, deleteTestEnvValue, setTestEnvValue } from "../test-utils/env.js";
import { GATEWAY_STARTUP_MUTATED_ENV_KEYS } from "./test-helpers.env.js";

export const GATEWAY_TEST_ENV_KEYS = [
  "HOME",
  ...GATEWAY_STARTUP_MUTATED_ENV_KEYS,
  "MAX_STATE_DIR",
  "MAX_CONFIG_PATH",
  "MAX_GATEWAY_TOKEN",
  "MAX_TEST_GATEWAY_OVERRIDE_TOKEN",
  "MAX_TEST_RUNTIME_OVERRIDE_TOKEN",
  "MAX_TEST_MINIMAL_GATEWAY",
  "MAX_SKIP_CHANNELS",
  "MAX_SKIP_GMAIL_WATCHER",
  "MAX_SKIP_CRON",
  "MAX_SKIP_CANVAS_HOST",
  "MAX_SKIP_BROWSER_CONTROL_SERVER",
  "MAX_SKIP_PROVIDERS",
  "MAX_BUNDLED_PLUGINS_DIR",
  "MAX_DISABLE_BUNDLED_PLUGINS",
] as const;

async function createEmptyBundledPluginsDir(tempHome: string): Promise<string> {
  const bundledPluginsDir = path.join(tempHome, "max-test-empty-bundled-plugins");
  await fs.mkdir(bundledPluginsDir, { recursive: true });
  return bundledPluginsDir;
}

export async function createGatewayConfigPath(tempHome: string): Promise<string> {
  const configPath = path.join(tempHome, ".max", "max.json");
  await fs.mkdir(path.dirname(configPath), { recursive: true });
  return configPath;
}

export async function removeGatewayTempHome(tempHome: string): Promise<void> {
  await fs.rm(tempHome, {
    recursive: true,
    force: true,
    maxRetries: 10,
    retryDelay: 50,
  });
}

export async function setupGatewayTempHome(params: { prefix: string; minimalGateway?: boolean }) {
  const envSnapshot = captureEnv([...GATEWAY_TEST_ENV_KEYS]);

  const tempHome = await fs.mkdtemp(path.join(os.tmpdir(), params.prefix));
  await fs.mkdir(path.join(tempHome, ".max"), { mode: 0o700 });
  setTestEnvValue("HOME", tempHome);
  setTestEnvValue("MAX_STATE_DIR", path.join(tempHome, ".max"));
  deleteTestEnvValue("MAX_CONFIG_PATH");
  setTestEnvValue("MAX_SKIP_CHANNELS", "1");
  setTestEnvValue("MAX_SKIP_GMAIL_WATCHER", "1");
  setTestEnvValue("MAX_SKIP_CRON", "1");
  setTestEnvValue("MAX_SKIP_CANVAS_HOST", "1");
  setTestEnvValue("MAX_SKIP_BROWSER_CONTROL_SERVER", "1");
  setTestEnvValue("MAX_SKIP_PROVIDERS", "1");
  if (params.minimalGateway) {
    setTestEnvValue("MAX_TEST_MINIMAL_GATEWAY", "1");
  } else {
    deleteTestEnvValue("MAX_TEST_MINIMAL_GATEWAY");
  }

  const workspaceDir = path.join(tempHome, "max");
  await fs.mkdir(workspaceDir, { recursive: true });
  setTestEnvValue("MAX_BUNDLED_PLUGINS_DIR", await createEmptyBundledPluginsDir(tempHome));
  setTestEnvValue("MAX_DISABLE_BUNDLED_PLUGINS", "1");
  return { envSnapshot, tempHome, workspaceDir };
}
