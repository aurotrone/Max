import {
  clearRuntimeConfigSnapshot,
  setRuntimeConfigSnapshot,
} from "../config/runtime-snapshot.js";
import { closeMaxStateDatabaseByPathAsync } from "../state/max-state-db.js";
import { resolveMaxStateSqlitePath } from "../state/max-state-db.paths.js";
import { withEnvAsync } from "../test-utils/env.js";

export async function withGatewayWorkerEnvironmentStartupState<T>(
  stateDir: string,
  run: () => Promise<T>,
): Promise<T> {
  const databasePath = resolveMaxStateSqlitePath({ MAX_STATE_DIR: stateDir });
  return await withEnvAsync({ MAX_STATE_DIR: stateDir }, async () => {
    setRuntimeConfigSnapshot({});
    let result: T;
    try {
      result = await run();
    } catch (bodyError) {
      const [cleanup] = await Promise.allSettled([
        closeMaxStateDatabaseByPathAsync(databasePath),
      ]);
      if (cleanup.status === "rejected") {
        throw new AggregateError(
          [bodyError, cleanup.reason],
          "Worker environment startup fixture and database cleanup failed",
          { cause: bodyError },
        );
      }
      throw bodyError;
    }
    await closeMaxStateDatabaseByPathAsync(databasePath);
    return result;
  }).finally(clearRuntimeConfigSnapshot);
}
