import { afterEach, beforeEach, vi } from "vitest";
import { useAutoCleanupTempDirTracker } from "../../../../test/helpers/temp-dir.js";
import { resolvePreferredMaxTmpDir } from "../../../infra/tmp-max-dir.js";
import {
  closeMaxStateDatabaseAsync,
  closeMaxStateDatabaseForTest,
  openMaxStateDatabase,
  type MaxStateDatabase,
} from "../../../state/max-state-db.js";
import { subagentRuns } from "../registry/subagent-registry-memory.js";
import { admitCompletionFixtureDatabase } from "./subagent-completion-admission.test-helpers.js";

export function useCompletionDatabase(prefix: string, closed?: () => void) {
  let database: MaxStateDatabase;
  const tempDirs = useAutoCleanupTempDirTracker(afterEach);
  beforeEach(async () => {
    vi.stubEnv("MAX_STATE_DIR", tempDirs.make(prefix, resolvePreferredMaxTmpDir()));
    database = openMaxStateDatabase();
    await admitCompletionFixtureDatabase();
  });
  afterEach(async () => {
    await closeMaxStateDatabaseAsync();
    closed?.();
    subagentRuns.clear();
    closeMaxStateDatabaseForTest();
    vi.unstubAllEnvs();
  });
  return {
    get value() {
      return database;
    },
    set value(opened: MaxStateDatabase) {
      database = opened;
    },
  };
}
