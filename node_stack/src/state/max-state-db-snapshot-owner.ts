import type { DatabaseSync } from "node:sqlite";
import type { EngineConnection } from "../infra/sql-connection.js";
import { isPostgresSqlConnection } from "../infra/sql-connection.js";
import { registerLiveSqliteSnapshotOwner } from "../infra/sqlite-live-snapshot.js";
import { resolveGlobalSingleton } from "../shared/global-singleton.js";
import type { MaxStateDatabase } from "./max-state-db-contract.js";

function createMaxStateSnapshotOwnerRegistry() {
  const releases = new WeakMap<DatabaseSync, () => void>();
  return {
    register(
      database: MaxStateDatabase,
      getCurrent: () => MaxStateDatabase | undefined,
    ): void {
      if (isPostgresSqlConnection(database.db)) {
        return;
      }
      releases.set(
        database.db,
        registerLiveSqliteSnapshotOwner({
          database: database.db,
          databasePath: database.path,
          assertCurrent: () => {
            if (getCurrent() !== database || !database.db.isOpen) {
              throw new Error("Max state snapshot owner is no longer current");
            }
          },
        }),
      );
    },
    release(database: EngineConnection): void {
      if (isPostgresSqlConnection(database)) {
        return;
      }
      releases.get(database)?.();
      releases.delete(database);
    },
  };
}

export const openAuroStateSnapshotOwners = resolveGlobalSingleton(
  Symbol.for("max.stateSnapshotOwners"),
  createMaxStateSnapshotOwnerRegistry,
);
