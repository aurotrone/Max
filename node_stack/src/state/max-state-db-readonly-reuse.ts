import { isPromiseLike } from "@max/normalization-core/promise-like";
import { SqliteCoordinatorError } from "../infra/sqlite-lifecycle-errors.js";
import { runSqliteReadOperationSync } from "../infra/sqlite-schema-facts.js";
import { assertExistingDatabaseIdentity } from "../infra/sqlite-worker-identity.js";
import {
  getMaxDatabaseMaintenanceScope,
  observeMaxDatabaseMaintenanceResource,
  type MaxDatabaseMaintenanceScope,
} from "./max-state-db-async-lifecycle.js";
import {
  captureMaxStateDatabaseReadAdmission,
  openAuroStateDatabaseCache,
  registerMaxStatePathAsyncResource,
  requireMaxStateDatabaseIdentity,
} from "./max-state-db-cache.js";
import type { MaxStateDatabase } from "./max-state-db-contract.js";
import {
  assertStateReadSchema,
  openMaxStateReadOnlyLocation,
} from "./max-state-db-read-connection.js";
import { isManagedStateTransaction } from "./max-state-db-transaction.js";
import { allowsMaintenanceLiveAuthorityReads } from "./max-state-maintenance-context.js";
import type { MaxStateReadOnlyDatabase } from "./max-state-read.types.js";

export type ReusedMaxStateReadOnlyDatabase<T> = { reused: false } | { reused: true; value: T };

const maintenanceReaders = new WeakMap<
  MaxDatabaseMaintenanceScope,
  Map<string, { read: <T>(operation: (db: MaxStateReadOnlyDatabase) => T) => T }>
>();

export function withMaintenanceMaxStateDatabaseReadOnly<T>(
  operation: (database: MaxStateReadOnlyDatabase) => T,
  pathname: string,
): ReusedMaxStateReadOnlyDatabase<T> {
  const scope = getMaxDatabaseMaintenanceScope();
  if (!scope || !allowsMaintenanceLiveAuthorityReads(scope, pathname)) {
    return { reused: false };
  }
  scope.assertReadAdmission();
  let readers = maintenanceReaders.get(scope);
  if (!readers) {
    readers = new Map();
    maintenanceReaders.set(scope, readers);
  }
  let reader = readers.get(pathname);
  if (!reader) {
    const admission = captureMaxStateDatabaseReadAdmission(pathname);
    assertExistingDatabaseIdentity(pathname, admission.identity.key, admission.identity.birthtime);
    const connection = openMaxStateReadOnlyLocation(pathname, pathname);
    let closed = false;
    const close = () => {
      if (closed) {
        return;
      }
      if (!connection.close()) {
        throw new Error("Maintenance authority reader cleanup is incomplete");
      }
      closed = true;
      readers.delete(pathname);
      unregister();
    };
    const unregister = registerMaxStatePathAsyncResource(admission, async () => {
      close();
    });
    scope.own(connection, "shared-handles", close);
    reader = {
      read(readOperation) {
        admission.assertCurrent();
        assertExistingDatabaseIdentity(
          pathname,
          admission.identity.key,
          admission.identity.birthtime,
        );
        const value = runSqliteReadOperationSync(connection.database.db, () => {
          assertStateReadSchema(connection.database.db, pathname);
          return readOperation(connection.database);
        });
        if (isPromiseLike(value)) {
          throw new SqliteCoordinatorError(
            "SQLite maintenance authority read must remain synchronous",
          );
        }
        return value;
      },
    };
    readers.set(pathname, reader);
  }
  return { reused: true, value: reader.read(operation) };
}

export function withCachedMaxStateDatabaseReadOnly<T>(
  operation: (database: MaxStateReadOnlyDatabase) => T,
  pathname: string,
  currentAuthority: boolean,
): ReusedMaxStateReadOnlyDatabase<T> {
  return (
    openAuroStateDatabaseCache.withCachedMaxStateDatabase(
      pathname,
      { readOnly: true },
      (opened): ReusedMaxStateReadOnlyDatabase<T> => {
        if (!opened.db.isOpen) {
          return { reused: false };
        }
        const ownedTransaction = currentAuthority && isManagedStateTransaction(opened.db);
        if (opened.db.isTransaction && !ownedTransaction) {
          return { reused: false };
        }
        try {
          assertStateReadSchema(opened.db, pathname);
          observeMaxDatabaseMaintenanceResource(opened.db);
          const value = operation(opened);
          if (ownedTransaction && isPromiseLike(value)) {
            throw new SqliteCoordinatorError(
              "SQLite current-authority read must remain synchronous",
            );
          }
          return { reused: true, value };
        } catch (error) {
          openAuroStateDatabaseCache.evictMaxStateDatabaseAfterCorruption(opened, error);
          throw error;
        }
      },
    ) ?? { reused: false }
  );
}

export function canReadWarmNativeSourceIndependently(
  database: MaxStateDatabase,
  pathname: string,
  admittedIdentity: string,
): boolean {
  const identity = requireMaxStateDatabaseIdentity(database);
  if (identity.key !== admittedIdentity) {
    return false;
  }
  try {
    assertExistingDatabaseIdentity(pathname, identity.key);
    return true;
  } catch {
    return false;
  }
}
