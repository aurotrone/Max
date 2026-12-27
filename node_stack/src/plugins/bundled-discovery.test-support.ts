import fs from "node:fs/promises";
import { closeMaxStateDatabaseByPathAsync } from "../state/max-state-db-cache.js";
import { resolveMaxStateSqlitePath } from "../state/max-state-db.paths.js";

export async function removeBundledDiscoveryStateRoot(stateDir: string): Promise<void> {
  await closeMaxStateDatabaseByPathAsync(
    resolveMaxStateSqlitePath({ MAX_STATE_DIR: stateDir } as NodeJS.ProcessEnv),
  );
  await fs.rm(stateDir, { recursive: true, force: true });
}
