import { afterEach } from "vitest";
import { createTempDirTracker } from "../../test/helpers/temp-dir.js";
import {
  closeMaxAgentDatabasesAsync,
  closeMaxAgentDatabasesForTest,
} from "./max-agent-db-lifecycle.js";
import {
  closeMaxStateDatabaseAsync,
  closeMaxStateDatabaseForTest,
} from "./max-state-db.js";

export function useAgentDatabaseDirectories(beforeClose: () => void | Promise<void> = () => {}) {
  const directories = createTempDirTracker();
  afterEach(async () => {
    await beforeClose();
    await closeMaxAgentDatabasesAsync();
    closeMaxAgentDatabasesForTest();
    await closeMaxStateDatabaseAsync();
    closeMaxStateDatabaseForTest();
    directories.cleanup();
  });
  return directories;
}
