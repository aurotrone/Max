import { resetPluginStateStoreForTests } from "max/plugin-sdk/plugin-state-test-runtime";
import { closeMaxStateDatabaseAsync } from "max/plugin-sdk/sqlite-runtime-testing";
import { useAutoCleanupTempDirTracker } from "max/plugin-sdk/test-env";
import { afterAll } from "vitest";

export function useMSTeamsStateTempDirs() {
  return useAutoCleanupTempDirTracker((cleanup) =>
    afterAll(async () => {
      await closeMaxStateDatabaseAsync();
      resetPluginStateStoreForTests();
      cleanup();
    }),
  );
}
