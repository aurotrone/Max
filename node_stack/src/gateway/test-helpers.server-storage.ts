import fs from "node:fs/promises";
import path from "node:path";
import { memorySessionActorOwners } from "../config/sessions/session-actor-memory-owner.js";
import { isPathInside } from "../infra/path-guards.js";
import {
  closeMaxAgentDatabasesAsync,
  closeMaxAgentDatabasesForTest,
} from "../state/max-agent-db.js";
import { drainMaxAgentWriteQueuesForTest } from "../state/max-agent-write-admission.test-support.js";
import { closeMaxStateDatabaseByPathAsync } from "../state/max-state-db.js";
import { resolveMaxStateSqlitePath } from "../state/max-state-db.paths.js";

export async function closeGatewayTestHomeDatabases(home: string): Promise<void> {
  await drainMaxAgentWriteQueuesForTest();
  for (const owner of memorySessionActorOwners.list()) {
    if (isPathInside(home, owner.path)) {
      memorySessionActorOwners.closeDatabase(owner);
    }
  }
  await closeMaxAgentDatabasesAsync(home);
  closeMaxAgentDatabasesForTest(home);
  await closeMaxStateDatabaseByPathAsync(
    resolveMaxStateSqlitePath({ MAX_STATE_DIR: path.join(home, ".max") }),
  );
}

export async function recreateGatewayTestStateDir(home: string, stateDir: string): Promise<void> {
  await closeGatewayTestHomeDatabases(home);
  await fs.rm(stateDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 25 });
  await fs.mkdir(stateDir, { recursive: true, mode: 0o700 });
}
