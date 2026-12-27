import { revokeSqliteDatabaseAdmissionsForPath } from "../infra/sqlite-database-admission.js";
import { isSqliteCorruptionError } from "../infra/sqlite-error-diagnostics.js";
import { throwSqliteLifecycleErrors } from "../infra/sqlite-lifecycle-errors.js";
import { runSqliteReadOperationSync } from "../infra/sqlite-schema-facts.js";
import type { MaxStateDatabase } from "./max-state-db-contract.js";
import { markMaxStateDatabaseFailure } from "./max-state-db-failure.js";

type CacheAdmissionOwner = {
  cachedDatabases: Map<string, MaxStateDatabase>;
  evict(database: MaxStateDatabase): boolean;
  invalidate(pathname: string): void;
  notifyTerminalFailure(pathname: string, error: Error): void;
};

export function createStateDatabaseCacheAdmission(owner: CacheAdmissionOwner) {
  return {
    closeTerminalFailure(pathname: string, error: Error): void {
      markMaxStateDatabaseFailure(error, pathname);
      revokeSqliteDatabaseAdmissionsForPath(pathname);
      owner.invalidate(pathname);
      const cached = owner.cachedDatabases.get(pathname);
      const errors: unknown[] = [];
      try {
        if (cached) {
          owner.evict(cached);
        }
      } catch (cleanupError) {
        errors.push(cleanupError);
      }
      try {
        owner.notifyTerminalFailure(pathname, error);
      } catch (notificationError) {
        errors.push(notificationError);
      }
      throwSqliteLifecycleErrors(errors, "Terminal shared-state failure cleanup failed");
    },
    read<T>(
      database: MaxStateDatabase,
      operation: (database: MaxStateDatabase) => T,
    ): T | undefined {
      if (!database.db.isOpen) {
        return operation(database);
      }
      let admitted = false;
      try {
        return runSqliteReadOperationSync(database.db, () => {
          admitted = true;
          return operation(database);
        });
      } catch (error) {
        if (admitted) {
          throw error;
        }
        const failure = error instanceof Error ? error : new Error(String(error));
        if (isSqliteCorruptionError(failure)) {
          owner.evict(database);
          return undefined;
        }
        throw failure;
      }
    },
  };
}
