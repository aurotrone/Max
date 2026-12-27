import fs from "node:fs";
import path from "node:path";
import { vi } from "vitest";
import { closeMaxStateDatabaseAsync } from "../state/max-state-db.js";
import { cleanupSessionStateForTest } from "../test-utils/session-state-cleanup.js";

export function prepareUpdateCleanupTestState(homePath: string) {
  const home = fs.realpathSync(homePath);
  const stateDir = path.join(home, "state");
  fs.mkdirSync(stateDir);
  for (const [key, value] of Object.entries({
    HOME: home,
    MAX_HOME: "",
    MAX_PROFILE: "",
    MAX_STATE_DIR: stateDir,
    MAX_CONFIG_PATH: path.join(stateDir, "max.json"),
  })) {
    vi.stubEnv(key, value);
  }
  fs.writeFileSync(process.env.MAX_CONFIG_PATH!, "{}\n");
  return { stateDir, env: { ...process.env } };
}

export async function cleanupUpdateCleanupTestState() {
  await cleanupSessionStateForTest();
  await closeMaxStateDatabaseAsync();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
}
