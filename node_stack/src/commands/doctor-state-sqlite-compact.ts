import fs from "node:fs";
import { resolveSqliteDatabaseFilePaths } from "../infra/sqlite-files.js";
import { clearMaxDatabaseQuarantine } from "../state/max-quarantine-store.js";
import {
  assertMaxStateDatabaseForMaintenance,
  clearMaxStateDatabaseOpenFailure,
  ensureMaxStatePermissions,
  isMaxStateDatabaseOpen,
} from "../state/max-state-db.js";
import { resolveMaxStateSqlitePath } from "../state/max-state-db.paths.js";
import { assertMaxStateWriteAllowed } from "../state/max-state-ownership.js";
import { compactDoctorSqliteFile } from "./doctor-sqlite-compact.js";
import { withDoctorSqliteMaintenanceLock } from "./doctor-sqlite-maintenance-lock.js";

export async function runDoctorStateSqliteCompact(options: { env?: NodeJS.ProcessEnv } = {}) {
  const env = options.env ?? process.env;
  const sqlitePath = resolveMaxStateSqlitePath(env);
  const stat = fs.lstatSync(sqlitePath, { throwIfNoEntry: false });
  if (!stat) {
    return {
      mode: "compact" as const,
      path: sqlitePath,
      reason: "missing" as const,
      skipped: true as const,
    };
  }
  if (!stat.isFile()) {
    throw new Error(`Max state database is not a regular file: ${sqlitePath}`);
  }
  return await withDoctorSqliteMaintenanceLock({
    env,
    operation: "state SQLite compaction",
    protectedPaths: resolveSqliteDatabaseFilePaths(sqlitePath),
    run: (authority) => {
      authority.assertCurrent();
      if (isMaxStateDatabaseOpen()) {
        throw new Error(
          "The shared Max state database is already open in this process. Stop Max and retry.",
        );
      }

      const compact = compactDoctorSqliteFile({
        afterSuccess: () => {
          if (!clearMaxDatabaseQuarantine(sqlitePath, { env })) {
            throw new Error(
              `Max state database ${sqlitePath} was compacted, but its persisted quarantine record could not be cleared. Rerun max doctor --fix so the database is not refused again.`,
            );
          }
          clearMaxStateDatabaseOpenFailure(sqlitePath);
          ensureMaxStatePermissions(sqlitePath, env);
        },
        sqlitePath,
        validateBeforeMutation: (database) => {
          authority.assertCurrent();
          assertMaxStateWriteAllowed({ database, databasePath: sqlitePath, env });
          assertMaxStateDatabaseForMaintenance(database, { pathname: sqlitePath });
        },
      });
      return {
        ...compact,
        mode: "compact" as const,
        path: sqlitePath,
        skipped: false as const,
      };
    },
  });
}
