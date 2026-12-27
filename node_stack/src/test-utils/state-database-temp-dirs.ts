import { afterEach, vi } from "vitest";
import { useAutoCleanupTempDirTracker } from "../../test/helpers/temp-dir.js";
import {
  closeMaxStateDatabaseAsync,
  closeMaxStateDatabaseForTest,
} from "../state/max-state-db.js";

export function useStateDatabaseTempDirs() {
  return useAutoCleanupTempDirTracker((cleanup) =>
    afterEach(async () => {
      vi.restoreAllMocks();
      await closeMaxStateDatabaseAsync();
      closeMaxStateDatabaseForTest();
      cleanup();
    }),
  );
}
