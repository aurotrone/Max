import path from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { useAutoCleanupTempDirTracker } from "../../test/helpers/temp-dir.js";
import { withDatabaseEngineSelection } from "../infra/database-engine/context.js";
import { createSqliteFamilyEngines } from "../infra/database-engine/selection-fixture.test-support.js";
import {
  getActiveMaxStateDatabaseReadSnapshotAsync,
  withExistingMaxStateDatabaseArtifactPreservingReadOnlyAsync,
} from "./max-state-db-readonly.js";
import { closeMaxStateDatabaseAsync, openMaxStateDatabase } from "./max-state-db.js";
import { withArtifactPreservingStateSnapshot } from "./max-state-inspection-snapshot.js";

const tempDirs = useAutoCleanupTempDirTracker(afterEach);
afterEach(async () => {
  await closeMaxStateDatabaseAsync();
  vi.unstubAllEnvs();
});

it("shares one private image with SQLite readers and none with readers selected for PostgreSQL", async () => {
  const stateDir = tempDirs.make("max-state-inspection-snapshot-");
  vi.stubEnv("MAX_STATE_DIR", stateDir);
  vi.stubEnv("XDG_CACHE_HOME", path.join(stateDir, "cache"));
  const databasePath = openMaxStateDatabase().path;
  await closeMaxStateDatabaseAsync();

  const seen = await withArtifactPreservingStateSnapshot(new AbortController().signal, async () => {
    const first = await getActiveMaxStateDatabaseReadSnapshotAsync();
    const again = await getActiveMaxStateDatabaseReadSnapshotAsync();
    const postgres = await withPostgresState(() =>
      getActiveMaxStateDatabaseReadSnapshotAsync(),
    );
    const postgresRead = await withPostgresState(() => settle(readExisting()));
    return { first: first?.location, again: again?.location, postgres, postgresRead };
  });
  const unscopedPostgresRead = await withPostgresState(() => settle(readExisting()));

  expect(seen.first).toBeDefined();
  expect(seen.first).not.toBe(databasePath);
  expect(seen.again).toBe(seen.first);
  expect(seen.postgres).toBeUndefined();
  expect(seen.postgresRead).toEqual(unscopedPostgresRead);
});

function withPostgresState<T>(operation: () => T): T {
  return withDatabaseEngineSelection(
    {
      effectiveEngines: createSqliteFamilyEngines({ state: "postgres" }),
      postgres: { connection: "postgres://fixture.invalid/state", schemaPrefix: "state" },
    },
    operation,
  );
}

function readExisting() {
  return withExistingMaxStateDatabaseArtifactPreservingReadOnlyAsync(() => "read");
}

async function settle<T>(read: Promise<T>) {
  try {
    return { value: await read };
  } catch (error) {
    return { error: String(error) };
  }
}
