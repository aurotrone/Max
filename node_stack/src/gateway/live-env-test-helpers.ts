import { deleteTestEnvValue, setTestEnvValue } from "../test-utils/env.js";
import { GATEWAY_STARTUP_MUTATED_ENV_KEYS } from "./test-helpers.env.js";

const COMMON_LIVE_ENV_NAMES = [
  ...GATEWAY_STARTUP_MUTATED_ENV_KEYS,
  "MAX_AGENT_RUNTIME",
  "MAX_CONFIG_PATH",
  "MAX_GATEWAY_TOKEN",
  "OPENAI_API_KEY",
  "OPENAI_BASE_URL",
  "MAX_SKIP_BROWSER_CONTROL_SERVER",
  "MAX_SKIP_CANVAS_HOST",
  "MAX_SKIP_CHANNELS",
  "MAX_SKIP_CRON",
  "MAX_SKIP_GMAIL_WATCHER",
  "MAX_STATE_DIR",
] as const;

export type LiveEnvSnapshot = Record<string, string | undefined>;

export function snapshotLiveEnv(extraNames: readonly string[] = []): LiveEnvSnapshot {
  const snapshot: LiveEnvSnapshot = {};
  for (const name of [...COMMON_LIVE_ENV_NAMES, ...extraNames]) {
    snapshot[name] = process.env[name];
  }
  return snapshot;
}

export function restoreLiveEnv(snapshot: LiveEnvSnapshot): void {
  for (const [name, value] of Object.entries(snapshot)) {
    if (value === undefined) {
      deleteTestEnvValue(name);
    } else {
      setTestEnvValue(name, value);
    }
  }
}
