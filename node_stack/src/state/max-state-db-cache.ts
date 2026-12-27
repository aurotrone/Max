import {
  assertStateDatabaseAccessAllowed,
  assertStateDatabaseReadAllowed,
  type PreparedStateDatabaseReadAccess,
} from "../infra/gateway-state-owner.js";
import { registerNodeSqliteKyselyQueryErrorHandler } from "../infra/kysely-sync-cache-state.js";
import { registerProcessExitCleanup } from "../infra/process-exit-cleanup.js";
import { isPostgresSqlConnection, type EngineConnection } from "../infra/sql-connection.js";
import {
  observeSqliteDatabaseAdmissionLocation,
  retireSqliteDatabaseDescriptorCustody,
} from "../infra/sqlite-database-admission.js";
import { isSqliteCorruptionError } from "../infra/sqlite-error-diagnostics.js";
import { throwSqliteLifecycleErrors } from "../infra/sqlite-lifecycle-errors.js";
import { createSqliteTerminalOpenLatch } from "../infra/sqlite-terminal-open-latch.js";
import type { DatabasePathIdentity } from "../infra/sqlite-worker-identity.js";
import { readGlobalSingleton, resolveGlobalSingleton } from "../shared/global-singleton.js";
import { MaxQuarantineReadCleanupError } from "./max-quarantine-error.js";
import { readMaxDatabaseQuarantineFailure } from "./max-quarantine-store.js";
import {
  createMaxStateDatabaseAsyncLifecycle,
  getMaxDatabaseMaintenanceScope,
  isMaxDatabaseMaintenanceResourceOwned,
  observeMaxDatabaseMaintenanceResource,
  type MaxStateDatabaseReadAdmission,
} from "./max-state-db-async-lifecycle.js";
import {
  assertStateDatabaseBorrowersReleased,
  createStateDatabaseRetainer,
  joinStateDatabaseBorrowersReleased,
  type StateDatabaseBorrowers,
} from "./max-state-db-borrow.js";
import { createStateDatabaseCacheAdmission } from "./max-state-db-cache.admission.js";
import { createStateDatabaseIdleRetirement } from "./max-state-db-cache.idle.js";
import type { StateDatabaseLifecycle } from "./max-state-db-cache.types.js";
import { createStateDatabaseWalOwner } from "./max-state-db-cache.wal.js";
import {
  STATE_DATABASE_LIFECYCLE_KEY,
  type MaxStateDatabase,
  type MaxStateDatabaseCloseOptions,
  type MaxStateDatabaseLifecycleEvent,
  type StateDatabaseHandle,
} from "./max-state-db-contract.js";
import {
  closeStateDatabaseHandle,
  readTrackedStateDatabaseIdentity,
} from "./max-state-db-handle.js";
import { invalidateMaxStateRuntimeIntegrity } from "./max-state-db-integrity-admission.js";
import { retainSqliteDatabaseRemovalExclusion } from "./max-state-db-removal-exclusion.js";
import { assertExistingMaxStateSchemaCacheAdmission } from "./max-state-db-schema-policy.js";
import { openAuroStateSnapshotOwners } from "./max-state-db-snapshot-owner.js";
import { resolveDatabasePath } from "./max-state-db.paths.js";
import type { MaxStateWorkerContext } from "./max-state-worker-context.types.js";

const stateDatabaseLifecycle = resolveGlobalSingleton<StateDatabaseLifecycle>(
  STATE_DATABASE_LIFECYCLE_KEY,
  () => ({
    cachedDatabases: new Map<string, MaxStateDatabase>(),
    retainedDatabaseHandles: new Map<EngineConnection, StateDatabaseHandle>(),
    idleTimers: new WeakMap(),
    idleReferences: new WeakMap(),
    unregisterRetainedExitClose: undefined,
    databaseIdentities: new WeakMap<EngineConnection, DatabasePathIdentity>(),
    borrowers: new WeakMap<EngineConnection, StateDatabaseBorrowers>(),
    databaseLifecycleListeners: new Set<(event: MaxStateDatabaseLifecycleEvent) => void>(),
    terminalOpenLatch: createSqliteTerminalOpenLatch({
      closeByPath: (pathname, error) => cacheAdmission.closeTerminalFailure(pathname, error),
    }),
    asyncResources: createMaxStateDatabaseAsyncLifecycle(),
  }),
  () => closeMaxStateDatabaseAsync(),
  "shared-state",
);
const {
  cachedDatabases,
  retainedDatabaseHandles,
  idleTimers,
  idleReferences,
  databaseIdentities,
  borrowers,
  databaseLifecycleListeners,
  terminalOpenLatch,
  asyncResources,
} = stateDatabaseLifecycle;

const { touch: touchStateDatabase, retain: retainMaxStateDatabaseForIdle } =
  createStateDatabaseIdleRetirement(stateDatabaseLifecycle, retireMaxStateDatabaseHandle);
const {
  register: registerStateDatabaseWalAdmission,
  readHealth: readMaxStateWalHealth,
  ownRetirement: ownStateDatabaseRetirement,
  stop: stopMaxStateDatabaseMaintenance,
} = createStateDatabaseWalOwner(
  stateDatabaseLifecycle,
  retainMaxStateDatabaseForIdle,
  requireMaxStateDatabaseIdentity,
);
export { readMaxStateWalHealth, retainMaxStateDatabaseForIdle };

function notifyMaxStateDatabaseLifecycle(event: MaxStateDatabaseLifecycleEvent): void {
  const notification =
    event.kind === "open-error"
      ? { ...event, identity: event.identity ?? asyncResources.knownIdentity(event.path) }
      : event;
  for (const listener of databaseLifecycleListeners) {
    listener(notification);
  }
}

function notifyMaxStateDatabaseClosed(database: StateDatabaseHandle): void {
  notifyMaxStateDatabaseLifecycle({
    kind: "closed",
    path: database.path,
    identity: requireMaxStateDatabaseIdentity(database),
  });
}

export function requireMaxStateDatabaseIdentity(
  database: Pick<StateDatabaseHandle, "db">,
): DatabasePathIdentity {
  const identity = databaseIdentities.get(database.db);
  if (!identity) {
    throw new Error("Published shared-state owner has no recorded database identity");
  }
  return identity;
}

const cacheAdmission = createStateDatabaseCacheAdmission({
  cachedDatabases,
  evict: evictCachedMaxStateDatabase,
  invalidate: (pathname) => asyncResources.invalidate(pathname),
  notifyTerminalFailure: (pathname, error) =>
    notifyMaxStateDatabaseLifecycle({
      kind: "terminal-failure",
      path: pathname,
      error,
      identity: asyncResources.knownIdentity(pathname),
    }),
});

export function registerMaxStateDatabaseLifecycleListener(
  listener: (event: MaxStateDatabaseLifecycleEvent) => void,
): () => void {
  databaseLifecycleListeners.add(listener);
  for (const database of cachedDatabases.values()) {
    if (database.db.isOpen) {
      listener({
        kind: "opened",
        database,
        identity: requireMaxStateDatabaseIdentity(database),
      });
    }
  }
  return () => databaseLifecycleListeners.delete(listener);
}

export function registerMaxStatePathCacheInvalidation<Key, Value extends { path: string }>(
  cache: Map<Key, Value>,
): () => void {
  return registerMaxStateDatabaseLifecycleListener((event) => {
    if (event.kind !== "opened") {
      for (const [key, value] of cache) {
        if (value.path === (event.identity?.canonicalPath ?? event.path)) {
          cache.delete(key);
        }
      }
    }
  });
}

function retainStateDatabaseClose(database: StateDatabaseHandle): void {
  retainedDatabaseHandles.set(database.db, database);
  stateDatabaseLifecycle.unregisterRetainedExitClose ??= registerProcessExitCleanup(
    closeMaxStateDatabase,
  );
}

function ownMaintenanceStateDatabaseHandle(database: StateDatabaseHandle): void {
  getMaxDatabaseMaintenanceScope()?.own(database.db, "shared-handles", async () => {
    const closingScope = getMaxDatabaseMaintenanceScope();
    if (!closingScope || !isMaxDatabaseMaintenanceResourceOwned(database.db, closingScope)) {
      return;
    }
    if (
      cachedDatabases.get(database.path) === database ||
      retainedDatabaseHandles.get(database.db) === database
    ) {
      await database.walMaintenance?.stop();
      if (
        isMaxDatabaseMaintenanceResourceOwned(database.db, closingScope) &&
        (cachedDatabases.get(database.path) === database ||
          retainedDatabaseHandles.get(database.db) === database)
      ) {
        retireMaxStateDatabaseHandle(database, false);
      }
    }
  });
}

function closeUnpublishedMaxStateDatabaseHandle(database: StateDatabaseHandle): unknown[] {
  const errors = closeMaxStateDatabaseHandle(database);
  if (retainedDatabaseHandles.get(database.db) === database) {
    ownMaintenanceStateDatabaseHandle(database);
  }
  return errors;
}

export const {
  retain: retainMaxStateDatabase,
  borrowForRead: borrowMaxStateDatabaseForAsyncRead,
  retainForIndependentRead: retainMaxStateDatabaseForIndependentRead,
} = createStateDatabaseRetainer(stateDatabaseLifecycle, {
  assertOpen(pathname, ownership, access) {
    assertMaxStateDatabaseOpenAllowed(pathname, ownership, access);
    assertExistingMaxStateSchemaCacheAdmission(pathname, stateDatabaseLifecycle);
  },
  capture: (pathname) => asyncResources.capture(pathname),
  retire: retireMaxStateDatabaseHandle,
  retainFailed: retainStateDatabaseClose,
  ownRetirement: ownStateDatabaseRetirement,
  touch: touchStateDatabase,
});

function closeMaxStateDatabaseHandle(
  database: StateDatabaseHandle,
  options?: Parameters<MaxStateDatabase["walMaintenance"]["close"]>[0],
): unknown[] {
  clearTimeout(idleTimers.get(database.db));
  idleTimers.delete(database.db);
  try {
    assertStateDatabaseBorrowersReleased(borrowers.get(database.db), database.path);
  } catch (error) {
    const owner = borrowers.get(database.db);
    if (owner) {
      owner.retiring = true;
      owner.retirement = {
        ordinary: true,
        isCurrent: () => true,
        retire: () => {
          throwSqliteLifecycleErrors(
            closeMaxStateDatabaseHandle(database, options),
            `Max state database cleanup failed for ${database.path}.`,
          );
          owner.cleanupComplete = true;
          borrowers.delete(database.db);
        },
      };
    }
    retainStateDatabaseClose(database);
    return [error];
  }
  idleReferences.delete(database.db);
  openAuroStateSnapshotOwners.release(database.db);
  const { errors, cleanupPending } = closeStateDatabaseHandle(database, options);
  if (database.db.isOpen || cleanupPending) {
    retainStateDatabaseClose(database);
  } else {
    retainedDatabaseHandles.delete(database.db);
  }
  if (cachedDatabases.get(database.path)?.db === database.db) {
    cachedDatabases.delete(database.path);
  }
  if (retainedDatabaseHandles.size === 0) {
    stateDatabaseLifecycle.unregisterRetainedExitClose?.();
    stateDatabaseLifecycle.unregisterRetainedExitClose = undefined;
  }
  return errors;
}

function evictCachedMaxStateDatabase(database: MaxStateDatabase): boolean {
  if (!isPostgresSqlConnection(database.db)) {
    invalidateMaxStateRuntimeIntegrity(database.db);
  }
  if (cachedDatabases.get(database.path) !== database) {
    return false;
  }
  asyncResources.invalidate(database.path);
  cachedDatabases.delete(database.path);
  notifyMaxStateDatabaseClosed(database);
  closeMaxStateDatabaseHandle(database, { checkpointMode: "PASSIVE" });
  return true;
}

function evictMaxStateDatabaseAfterCorruption(
  database: MaxStateDatabase,
  error: unknown,
): boolean {
  return isSqliteCorruptionError(error) && evictCachedMaxStateDatabase(database);
}

function publishMaxStateDatabase(
  database: MaxStateDatabase,
  env: NodeJS.ProcessEnv,
): MaxStateDatabase {
  const { db, path: pathname } = database;
  const { identity, admission } = asyncResources.publish(pathname);
  databaseIdentities.set(db, readTrackedStateDatabaseIdentity(db) ?? identity);
  cachedDatabases.set(pathname, database);
  registerStateDatabaseWalAdmission(database, identity, admission, env);
  touchStateDatabase(database);
  openAuroStateSnapshotOwners.register(database, () => cachedDatabases.get(pathname));
  ownMaintenanceStateDatabaseHandle(database);
  notifyMaxStateDatabaseLifecycle({ kind: "opened", database, identity });
  if (!isPostgresSqlConnection(db)) {
    registerNodeSqliteKyselyQueryErrorHandler(db, (error) => {
      if (!db.isTransaction && isSqliteCorruptionError(error)) {
        evictCachedMaxStateDatabase(database);
      }
    });
  }
  terminalOpenLatch.clear(pathname);
  return database;
}

function getCachedMaxStateDatabase(
  pathname: string,
  options?: { readOnly: true },
): MaxStateDatabase | undefined {
  const resolvedPath = resolveDatabasePath({ path: pathname });
  const runtimeFailure = terminalOpenLatch.get(resolvedPath);
  if (runtimeFailure) {
    throw runtimeFailure;
  }
  const database = readCachedMaxStateDatabase(resolvedPath, options?.readOnly === true);
  if (database) {
    touchStateDatabase(database);
  }
  return database;
}

function readCachedMaxStateDatabase(
  resolvedPath: string,
  readOnly: boolean,
): MaxStateDatabase | undefined {
  const maintenance = getMaxDatabaseMaintenanceScope();
  if (readOnly) {
    maintenance?.assertReadAdmission();
  } else {
    maintenance?.assertAdmission();
  }
  assertExistingMaxStateSchemaCacheAdmission(resolvedPath, stateDatabaseLifecycle);
  const database = cachedDatabases.get(resolvedPath);
  if (database && borrowers.get(database.db)?.retiring) {
    throw new Error(`Max state database native borrower cleanup is pending: ${resolvedPath}`);
  }
  return database;
}

export function prepareMaxStateCachedRead(pathname: string) {
  const resolvedPath = resolveDatabasePath({ path: pathname });
  getCachedMaxStateDatabase(resolvedPath, { readOnly: true });
  const admission = asyncResources.capture(resolvedPath);
  return () => {
    admission.assertCurrent();
    return readCachedMaxStateDatabase(resolvedPath, true);
  };
}

function withCachedMaxStateDatabase<T>(
  pathname: string,
  options: { readOnly: true } | undefined,
  operation: (database: MaxStateDatabase) => T,
): T | undefined {
  const database = getCachedMaxStateDatabase(pathname, options);
  return database && cacheAdmission.read(database, operation);
}

function getMaxStateDatabaseIfOpenAtPath(pathname: string): MaxStateDatabase | undefined {
  const cached = getCachedMaxStateDatabase(pathname);
  observeMaxDatabaseMaintenanceResource(cached?.db.isOpen ? cached.db : undefined);
  return cached?.db.isOpen ? cached : undefined;
}

function closeStaleCachedMaxStateDatabase(database: MaxStateDatabase): void {
  if (cachedDatabases.get(database.path) !== database) {
    return;
  }
  asyncResources.invalidate(database.path);
  const errors = closeMaxStateDatabaseHandle(database);
  notifyMaxStateDatabaseClosed(database);
  throwSqliteLifecycleErrors(
    errors,
    `Stale Max state database cleanup failed for ${database.path}.`,
  );
}

export function recordMaxStateDatabaseOpenFailure(pathname: string, error: Error): void {
  terminalOpenLatch.record(resolveDatabasePath({ path: pathname }), error);
}

export function clearMaxStateDatabaseOpenFailure(pathname: string): void {
  const resolvedPath = resolveDatabasePath({ path: pathname });
  terminalOpenLatch.clear(resolvedPath);
  asyncResources.invalidate(resolvedPath);
  notifyMaxStateDatabaseLifecycle({
    kind: "failure-cleared",
    path: resolvedPath,
    identity: asyncResources.knownIdentity(resolvedPath),
  });
}

export async function getMaxStateDatabaseTerminalFailureAsync(
  context: MaxStateWorkerContext,
  signal?: AbortSignal,
): Promise<Error | undefined> {
  context.admission.assertCurrent();
  signal?.throwIfAborted();
  return terminalOpenLatch.get(context.admission.databasePath);
}

function assertMaxStateDatabaseOpenAllowed(
  pathname: string,
  ownership?: "cached-read",
  access?: PreparedStateDatabaseReadAccess,
): void {
  const resolvedPath = resolveDatabasePath({ path: pathname });
  const assertAllowed =
    ownership === "cached-read" ? assertStateDatabaseReadAllowed : assertStateDatabaseAccessAllowed;
  if (ownership === "cached-read" && access) {
    access.assertReadAllowed();
  } else {
    assertAllowed(pathname);
  }
  const { identity } = asyncResources.capture(resolvedPath);
  const terminalFailure = terminalOpenLatch.get(resolvedPath);
  if (terminalFailure) {
    throw terminalFailure;
  }
  for (const database of retainedDatabaseHandles.values()) {
    if (
      borrowers.get(database.db)?.retiring &&
      (database.path === resolvedPath || databaseIdentities.get(database.db)?.key === identity.key)
    ) {
      throw new Error(`Max state database native borrower cleanup is pending: ${pathname}`);
    }
  }
}

function recordMaxStateDatabaseLifecycleOpenError(pathname: string, error: unknown): void {
  const resolvedPath = resolveDatabasePath({ path: pathname });
  notifyMaxStateDatabaseLifecycle({ kind: "open-error", path: resolvedPath, error });
}

function assertMaxStateDatabaseFreshOpenAllowedAtPath(
  pathname: string,
  env: NodeJS.ProcessEnv,
  onNativeCleanupFailure?: (error: MaxQuarantineReadCleanupError) => void,
  refreshQuarantineIdentity?: true,
): void {
  assertMaxStateDatabaseOpenAllowed(pathname);
  let quarantineFailure: Error | undefined;
  try {
    const options = { env, refreshIdentity: refreshQuarantineIdentity };
    quarantineFailure = readMaxDatabaseQuarantineFailure("state", pathname, options);
  } catch (error) {
    if (!(error instanceof MaxQuarantineReadCleanupError)) {
      throw error;
    }
    onNativeCleanupFailure?.(error);
  }
  if (quarantineFailure?.cause instanceof MaxQuarantineReadCleanupError) {
    onNativeCleanupFailure?.(quarantineFailure.cause);
  }
  if (quarantineFailure) {
    cacheAdmission.closeTerminalFailure(pathname, quarantineFailure);
    throw quarantineFailure;
  }
}

function retireMaxStateDatabaseHandle(
  database: StateDatabaseHandle,
  retireAdmission = true,
  options?: MaxStateDatabaseCloseOptions,
): void {
  assertStateDatabaseBorrowersReleased(borrowers.get(database.db), database.path);
  const borrowedOwner = borrowers.get(database.db);
  try {
    const wasCached = cachedDatabases.get(database.path)?.db === database.db;
    if (retireAdmission) {
      asyncResources.invalidate(database.path);
    }
    const errors = closeMaxStateDatabaseHandle(database, options);
    if (wasCached && retireAdmission) {
      try {
        notifyMaxStateDatabaseClosed(database);
      } catch (error) {
        errors.push(error);
      }
    }
    throwSqliteLifecycleErrors(
      errors,
      `Max state database cleanup failed for ${database.path}.`,
    );
  } catch (error) {
    if (borrowedOwner) {
      retainStateDatabaseClose(database);
    }
    throw error;
  }
  if (borrowedOwner) {
    borrowedOwner.cleanupComplete = true;
    borrowers.delete(database.db);
  }
}

function stateDatabaseHandlesAt(pathname?: string, identity?: DatabasePathIdentity) {
  return [...new Set([...retainedDatabaseHandles.values(), ...cachedDatabases.values()])].filter(
    (database) =>
      pathname === undefined ||
      database.path === pathname ||
      (identity !== undefined && databaseIdentities.get(database.db)?.key === identity.key),
  );
}

function retireMaxStateDatabaseHandles(
  pathname?: string,
  options?: MaxStateDatabaseCloseOptions,
  identity?: DatabasePathIdentity,
): boolean {
  const databases = stateDatabaseHandlesAt(pathname, identity);
  const errors: unknown[] = [];
  for (const database of databases) {
    try {
      retireMaxStateDatabaseHandle(database, true, options);
    } catch (error) {
      errors.push(error);
    }
  }
  throwSqliteLifecycleErrors(errors, "Max state database cleanup failed.");
  return databases.length > 0;
}

export function closeMaxStateDatabaseByPath(
  pathname: string,
  options?: MaxStateDatabaseCloseOptions,
): boolean {
  return retireMaxStateDatabaseHandles(
    resolveDatabasePath({ path: pathname }),
    options,
    asyncResources.identity(pathname),
  );
}

export function retireMaxStateDatabaseByPath(pathname: string): boolean {
  const resolvedPath = resolveDatabasePath({ path: pathname });
  const identity = asyncResources.identity(pathname);
  if (
    stateDatabaseHandlesAt(resolvedPath, identity).some(
      (database) => borrowers.get(database.db)?.references.size,
    )
  ) {
    return false;
  }
  return retireMaxStateDatabaseHandles(resolvedPath, undefined, identity);
}

export function closeMaxStateDatabase(options?: MaxStateDatabaseCloseOptions): void {
  retireMaxStateDatabaseHandles(undefined, options);
}

export const registerMaxStateDatabaseAsyncResource = asyncResources.register;

export function registerMaxStatePathAsyncResource(
  admission: Pick<MaxStateDatabaseReadAdmission, "identity">,
  close: () => Promise<void>,
): () => void {
  return registerMaxStateDatabaseAsyncResource({
    close(identity) {
      if (
        !identity ||
        identity.key === admission.identity.key ||
        identity.canonicalPath === admission.identity.canonicalPath
      ) {
        return close();
      }
      return Promise.resolve();
    },
  });
}

export const captureMaxStateDatabaseReadAdmission = asyncResources.capture;

export const captureMaxStateIntegrityAdmission = asyncResources.integrity;

export function publishMaxStateDatabaseWorkerAdmission(
  admission: MaxStateDatabaseReadAdmission,
  preparedIdentity?: DatabasePathIdentity,
  createdIdentity?: DatabasePathIdentity,
): void {
  if (preparedIdentity) {
    admission.assertCurrent();
  }
  asyncResources.publish(admission.databasePath, preparedIdentity, createdIdentity);
  admission.assertCurrent();
  observeSqliteDatabaseAdmissionLocation(admission.databasePath, admission.identity);
}

export function closeMaxStateDatabaseByPathAsync(
  pathname: string,
  options?: MaxStateDatabaseCloseOptions,
): Promise<boolean> {
  const resolvedPath = resolveDatabasePath({ path: pathname });
  return asyncResources.close(resolvedPath, async (identity) => {
    await stopMaxStateDatabaseMaintenance(resolvedPath, identity);
    return retireMaxStateDatabaseHandles(resolvedPath, options, identity);
  });
}

export function closeMaxStateDatabaseWorkersByPathAsync(pathname: string): Promise<boolean> {
  return asyncResources.close(resolveDatabasePath({ path: pathname }), () => false);
}

export async function closeMaxStateDatabaseAsync(
  options?: MaxStateDatabaseCloseOptions,
): Promise<void> {
  await asyncResources.close(undefined, async () => {
    await stopMaxStateDatabaseMaintenance();
    return retireMaxStateDatabaseHandles(undefined, options);
  });
}

export async function joinMaxStateDatabaseBorrowers(): Promise<void> {
  await Promise.all(
    stateDatabaseHandlesAt().map((database) =>
      joinStateDatabaseBorrowersReleased(borrowers.get(database.db), database.path),
    ),
  );
}

export async function releaseMaxStateDatabaseCustody(
  finalWrite?: () => Promise<void>,
): Promise<void> {
  await closeMaxStateDatabaseAsync(finalWrite ? { checkpointMode: "PASSIVE" } : undefined);
  await finalWrite?.();
  retireSqliteDatabaseDescriptorCustody();
}

export function isMaxStateDatabaseOpen(pathname?: string): boolean {
  if (pathname !== undefined) {
    return cachedDatabases.get(resolveDatabasePath({ path: pathname }))?.db.isOpen === true;
  }
  return Array.from(cachedDatabases.values()).some((database) => database.db.isOpen);
}

export function closeMaxStateDatabaseForTest(): void {
  closeMaxStateDatabase();
  terminalOpenLatch.clearAll();
}

export function assertPublishedMaxStateDatabaseLifecycle(): void {
  if (readGlobalSingleton(STATE_DATABASE_LIFECYCLE_KEY) !== stateDatabaseLifecycle) {
    throw new Error(
      "Max state database lifecycle is retired; its owners cannot serve the published lifecycle",
    );
  }
}

export const openAuroStateDatabaseCache = {
  assertMaxStateDatabaseFreshOpenAllowedAtPath,
  assertMaxStateDatabaseOpenAllowed,
  clearMaxStateDatabaseOpenFailure,
  closeMaxStateDatabase,
  closeMaxStateDatabaseByPath,
  retireMaxStateDatabaseByPath,
  closeMaxStateDatabaseForTest,
  closeMaxStateDatabaseHandle,
  closeUnpublishedMaxStateDatabaseHandle,
  closeStaleCachedMaxStateDatabase,
  evictCachedMaxStateDatabase,
  evictMaxStateDatabaseAfterCorruption,
  getCachedMaxStateDatabase,
  peekMaxStateDatabaseConnection: (pathname: string): EngineConnection | undefined =>
    cachedDatabases.get(resolveDatabasePath({ path: pathname }))?.db,
  withCachedMaxStateDatabase,
  getMaxStateDatabaseRecordedFailure: terminalOpenLatch.peek,
  getMaxStateDatabaseIfOpenAtPath,
  getKnownMaxStateDatabaseIdentity: asyncResources.knownIdentity,
  isMaxStateDatabaseOpen,
  isMaxStateDatabaseSchemaReady: (database: MaxStateDatabase): boolean =>
    cachedDatabases.get(database.path) === database && database.db.isOpen,
  publishMaxStateDatabase,
  recordMaxStateDatabaseOpenFailure,
  recordMaxStateDatabaseLifecycleOpenError,
  async reconcileFailedWorkerAdmission(
    admission: MaxStateDatabaseReadAdmission,
  ): Promise<void> {
    await asyncResources.retireChangedAdmission(admission);
    admission.assertCurrent();
  },
  touchStateDatabase,
};

export async function prepareMaxStateDatabaseRemoval(
  pathname: string,
  assertOwnerCurrent: () => void,
) {
  const databasePath = resolveDatabasePath({ path: pathname });
  const maintenance = getMaxDatabaseMaintenanceScope();
  if (!maintenance?.ownsSchemaMaintenance) {
    throw new Error("State removal requires the installation's maintenance owner");
  }
  maintenance.assertAdmission();
  const releaseAdmission = asyncResources.holdExclusion(databasePath);
  try {
    await closeMaxStateDatabaseByPathAsync(databasePath);
    maintenance.assertOwnerCurrent();
    retainSqliteDatabaseRemovalExclusion(databasePath, maintenance);
    maintenance.assertOwnerCurrent();
  } catch (error) {
    releaseAdmission();
    throw error;
  }
  let active = true;
  return {
    assertCurrent() {
      if (!active) {
        throw new Error("State removal admission has been released");
      }
      assertOwnerCurrent();
    },
    release() {
      if (active) {
        active = false;
        releaseAdmission();
      }
    },
  };
}
