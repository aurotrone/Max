import { existsSync } from "node:fs";
import { withEngineStoreAdmission } from "../infra/database-engine/admission-scope.js";
import { requireNativeDatabaseFile } from "../infra/database-engine/physical-facts.js";
import {
  assertStateDatabaseAccessAllowed,
  withStateDatabaseColdAdmission,
} from "../infra/gateway-state-owner.js";
import type { EngineConnection } from "../infra/sql-connection.js";
import { isPostgresSqlConnection } from "../infra/sql-connection.js";
import {
  normalizeSqliteNonNegativeInteger,
  runWithSqliteBusyTimeout,
  setSqliteBusyTimeout,
  type SqliteLockFailureReporting,
} from "../infra/sqlite-busy-timeout.js";
import { createSqliteLifecycleAggregateError } from "../infra/sqlite-lifecycle-errors.js";
import { captureSqliteReaderOwner } from "../infra/sqlite-reader-lifecycle.js";
import { resolveSqliteInspectionSignal } from "../infra/sqlite-readonly-worker-context.js";
import {
  getAdmittedSqliteSchemaFacts,
  invalidateSqliteSchemaFacts,
} from "../infra/sqlite-schema-facts.js";
import {
  openSqliteReadOnlyDatabase,
  prepareArtifactPreservingSqliteRead,
} from "../infra/sqlite-snapshot-source.js";
import { assertTransactionUsable } from "../infra/sqlite-transaction.js";
import {
  StateSchemaMutationConflictError,
  withStateDatabaseSchemaMaintenance,
  withStateDatabaseSchemaMaintenanceAsync,
} from "../infra/state-database-maintenance.js";
import { getAsyncWorkSignal } from "../shared/async-work-scope.js";
import { isArtifactPreservingStateRead } from "./artifact-preserving-state-reads.js";
import {
  getStateSchemaVersionAdmission,
  readPublishedStateSchemaVersion,
} from "./max-state-db-admission.js";
import {
  getMaxDatabaseMaintenanceScope,
  observeMaxDatabaseMaintenanceResource,
} from "./max-state-db-async-lifecycle.js";
import {
  closeMaxStateDatabaseByPathAsync,
  openAuroStateDatabaseCache as stateDbCache,
  recordMaxStateDatabaseOpenFailure,
} from "./max-state-db-cache.js";
import {
  MAX_DATABASE_SCHEMA_DOCS_URL,
  MAX_SQLITE_BUSY_TIMEOUT_MS,
  MAX_STATE_SCHEMA_VERSION,
  type MaxStateDatabase,
  type MaxStateDatabaseOptions,
  type StateWriteTransactionOptions,
} from "./max-state-db-contract.js";
import {
  repairDoctorStateSchema,
  repairDoctorStateSchemaAsync,
} from "./max-state-db-doctor-repair.js";
import { openDoctorStateSchemaReadAdmission } from "./max-state-db-doctor-schema.js";
import { assertStateFileSnapshotAllowed, isStatePostgres } from "./max-state-db-engine.js";
import { assertStateDatabaseSchemaAdmission } from "./max-state-db-existing-schema.js";
import { needsMaxStateDatabaseSchemaRepair } from "./max-state-db-fast-path.js";
import {
  assertMaxStateDatabaseForMaintenance,
  markCurrentStateSchemaVersion,
} from "./max-state-db-maintenance.js";
import {
  openUnpublishedStateDatabase,
  openUnpublishedStateDatabaseAsync,
  runStateOpenSteps,
  runStateOpenStepsAsync,
} from "./max-state-db-open.js";
import { ensureMaxStatePermissions } from "./max-state-db-permissions.js";
import { readOnlyStateDatabase } from "./max-state-db-read-connection.js";
import { withExistingMaxStateDatabaseReadOnly } from "./max-state-db-readonly.js";
import { repairStateSchema, repairStateSchemaAsync } from "./max-state-db-repair.js";
import {
  assertMaxStateSchemaRepairAllowed,
  isExistingMaxStateSchema,
  recordExistingMaxStateSchemaDatabase,
} from "./max-state-db-schema-policy.js";
import { ensureMaxStateRuntimeSchema as ensureSchema } from "./max-state-db-schema-runtime.js";
import {
  admitStateSchemaFacts,
  assertSupportedStateSchemaVersion,
  readStateSchemaContentVersion,
} from "./max-state-db-schema-version.js";
import {
  initializeNativeMaxStateConnection,
  withMaxStateStartupCheckpointConnection,
} from "./max-state-db-startup-checkpoint.js";
import { runManagedStateTransaction } from "./max-state-db-transaction.js";
import { resolveDatabasePath } from "./max-state-db.paths.js";
import { assertMaxStateWriteAllowedAtPath } from "./max-state-ownership-preflight.js";
import {
  assertMaxStateWriteAllowed,
  isMaxStateWriteContentionError,
} from "./max-state-ownership.js";
import { withPostgresSchemaAdmissionRetry } from "./max-state-postgres-admission.js";
import {
  readStateSchemaPublicationBlocker,
  type StateSchemaPublicationBlocker,
} from "./max-state-schema-publication.js";

export { registerMaxStateDatabaseLifecycleListener } from "./max-state-db-cache.js";

export { MAX_DATABASE_SCHEMA_DOCS_URL, MAX_SQLITE_BUSY_TIMEOUT_MS };
export type {
  MaxStateDatabase,
  MaxStateDatabaseOptions,
  MaxStateDatabaseSchemaMigration,
} from "./max-state-db-contract.js";
export { assertMaxStateDatabaseForMaintenance } from "./max-state-db-maintenance.js";
export { ensureMaxStatePermissions } from "./max-state-db-permissions.js";
export { detectMaxStateDatabaseSchemaMigrations } from "./max-state-db-schema-discovery.js";

const deferredStateDatabases = new WeakSet<EngineConnection>();

type StateSchemaRepairResult = { changes: string[]; warnings: string[]; failure?: unknown };

export function repairMaxStateDatabaseSchema(
  options: MaxStateDatabaseOptions & {
    versionMigrationOnly?: boolean;
    integrityCheck?: "quick" | "full";
  } = {},
): StateSchemaRepairResult {
  if (isStatePostgres()) {
    openMaxStateDatabase(options);
    return { changes: [], warnings: [] };
  }
  return repairDoctorStateSchema(options, options.versionMigrationOnly ? "version" : "doctor");
}

export async function repairMaxStateDatabaseIndexesForDoctor(
  options: MaxStateDatabaseOptions & { integrityCheck?: "quick" | "full" } = {},
): Promise<StateSchemaRepairResult> {
  if (isStatePostgres()) {
    await openMaxStateDatabaseForDoctor(options);
    return { changes: [], warnings: [] };
  }
  return repairDoctorStateSchemaAsync(options, "indexes");
}

export async function repairMaxStateDatabaseReadabilityForDoctor(
  options: MaxStateDatabaseOptions & { integrityCheck?: "quick" | "full" } = {},
): Promise<StateSchemaRepairResult> {
  if (isStatePostgres()) {
    await openMaxStateDatabaseForDoctor(options);
    return { changes: [], warnings: [] };
  }
  return repairDoctorStateSchemaAsync(options, "readability");
}

export async function prepareMaxStateDatabaseSchema(
  options: MaxStateDatabaseOptions & {
    integrityCheck?: "quick" | "full";
    legacyCronDefaultStoreKey?: string;
  } = {},
  mode: "automatic" | "doctor-preparation" | "doctor" = "automatic",
): Promise<StateSchemaRepairResult> {
  if (isStatePostgres()) {
    await openMaxStateDatabaseForDoctor(options);
    return { changes: [], warnings: [] };
  }
  const env = options.env ?? process.env;
  const pathname = resolveDatabasePath(options);
  assertMaxStateSchemaRepairAllowed(pathname);
  if (!existsSync(pathname)) {
    return { changes: [], warnings: [] };
  }

  const scope = mode === "automatic" ? "automatic" : "doctor";
  await assertMaxStateWriteAllowedAtPath({
    databasePath: pathname,
    env,
    recoverOrphanedSidecars: false,
    ...(scope === "doctor"
      ? { openStateSchemaReadAdmission: openDoctorStateSchemaReadAdmission }
      : {}),
  });
  let repairStarted = false;
  try {
    let needsRepair =
      mode === "doctor" &&
      (
        await (
          await import("./max-state-db-doctor-repair-plan.js")
        ).planMaxStateDatabaseDoctorRepair({ env, integrityCheck: options.integrityCheck })
      ).decision !== "none";
    if (mode === "doctor" && !needsRepair) {
      return { changes: [], warnings: [] };
    }
    if (mode === "doctor-preparation") {
      try {
        stateDbCache.assertMaxStateDatabaseFreshOpenAllowedAtPath(pathname, env);
      } catch {
        needsRepair = true;
      }
    }
    if (
      !needsRepair &&
      !(await needsMaxStateDatabaseSchemaRepair(pathname, scope, options.integrityCheck))
    ) {
      return { changes: [], warnings: [] };
    }
    repairStarted = true;
    await closeMaxStateDatabaseByPathAsync(pathname);
    const repairArgs: Parameters<typeof repairStateSchema> = [
      pathname,
      env,
      scope,
      options.integrityCheck,
      options.legacyCronDefaultStoreKey,
    ];
    return scope === "automatic"
      ? withStateDatabaseSchemaMaintenance({ databasePath: pathname }, () =>
          repairStateSchema(...repairArgs),
        )
      : await withStateDatabaseSchemaMaintenanceAsync({ databasePath: pathname }, () =>
          repairStateSchemaAsync(...repairArgs),
        );
  } finally {
    if (repairStarted) {
      await closeMaxStateDatabaseByPathAsync(pathname);
    }
  }
}

export function withMaxStateStartupMigrationCheckpointDatabase<T>(
  callback: (db: EngineConnection) => T,
  options: MaxStateDatabaseOptions & {
    atomic?: boolean;
    retireOnClose?: boolean;
    singleStatement?: true;
  } = {},
): T {
  assertMaxStateSchemaRepairAllowed(resolveDatabasePath(options));
  if (isStatePostgres()) {
    return withEngineStoreAdmission(() => {
      const database = openMaxStateDatabase(options);
      try {
        return runMaxStateWriteTransaction(({ db }) => callback(db), { ...options, database });
      } finally {
        if (options.retireOnClose) {
          stateDbCache.retireMaxStateDatabaseByPath(database.path);
        }
      }
    });
  }
  const database = getMaxStateDatabaseIfOpen(options);
  if (database && isPostgresSqlConnection(database.db)) {
    requireNativeDatabaseFile("postgres", "repair");
  }
  if (
    database &&
    getAdmittedSqliteSchemaFacts(database.db)?.userVersion === MAX_STATE_SCHEMA_VERSION
  ) {
    const result = runMaxStateWriteTransaction(
      ({ db }) => {
        if (isPostgresSqlConnection(db)) {
          requireNativeDatabaseFile("postgres", "repair");
        }
        return callback(db);
      },
      { env: options.env, path: database.path },
      {
        operationLabel: "state.startup-checkpoint.write",
        singleStatement: options.singleStatement,
      },
    );
    if (options.retireOnClose) {
      stateDbCache.retireMaxStateDatabaseByPath(database.path);
    }
    return result;
  }
  return withMaxStateStartupCheckpointConnection(callback, options, ensureSchema);
}

export function initializeNativeMaxStateDatabase(
  options: MaxStateDatabaseOptions = {},
): void {
  if (isStatePostgres()) {
    requireNativeDatabaseFile("postgres", "repair");
  }
  initializeNativeMaxStateConnection(options, (db, pathname, env, initialization) =>
    ensureSchema(db, pathname, env, initialization, MAX_SQLITE_BUSY_TIMEOUT_MS, true),
  );
}

export { openExistingMaxStateDatabaseReadOnly } from "./max-state-db-read-connection.js";

type StateDatabaseOpenStep = {
  run(): MaxStateDatabase;
  runAsync(): Promise<MaxStateDatabase>;
};

function openMaxStateDatabaseWithBusyTimeout(
  ...args: Parameters<typeof openStateDatabaseSteps>
): MaxStateDatabase {
  return runStateOpenSteps(openStateDatabaseSteps(...args));
}

type DoctorStateDatabaseOpenOptions = MaxStateDatabaseOptions & {
  clientCredentialMigrationFromVersion?: number;
};

export async function openMaxStateDatabaseForDoctor(
  options: DoctorStateDatabaseOpenOptions = {},
): Promise<MaxStateDatabase> {
  const signal = resolveSqliteInspectionSignal(getAsyncWorkSignal());
  await prepareArtifactPreservingSqliteRead(
    options.database?.path ?? resolveDatabasePath(options),
    signal,
  );
  return runStateOpenStepsAsync(openStateDatabaseSteps(options));
}

function* openStateDatabaseSteps(
  options: DoctorStateDatabaseOpenOptions = {},
  busyTimeoutMs = MAX_SQLITE_BUSY_TIMEOUT_MS,
  lockFailureReporting: SqliteLockFailureReporting = "report",
  remainingColdAdmissionTimeout?: () => number,
): Generator<StateDatabaseOpenStep, MaxStateDatabase, MaxStateDatabase> {
  getMaxDatabaseMaintenanceScope()?.assertAdmission();
  const env = options.env ?? process.env;
  const pathname = options.database?.path ?? resolveDatabasePath(options);
  if (isArtifactPreservingStateRead("agent", pathname)) {
    assertStateFileSnapshotAllowed();
    stateDbCache.assertMaxStateDatabaseFreshOpenAllowedAtPath(pathname, env);
    const db = openSqliteReadOnlyDatabase(pathname, { timeout: busyTimeoutMs });
    assertSupportedStateSchemaVersion(db, pathname);
    return readOnlyStateDatabase({ db, path: pathname }, () => {
      db.close();
      return true;
    });
  }
  const existingSchema = !options.database && isExistingMaxStateSchema(pathname);
  const cached = options.database ?? stateDbCache.getCachedMaxStateDatabase(pathname);
  if (cached && (options.database || cached.db.isOpen)) {
    if (!options.database) {
      stateDbCache.assertMaxStateDatabaseOpenAllowed(pathname);
    }
    assertStateDatabaseSchemaAdmission(cached);
    assertMaxStateWriteAllowed({
      database: cached.db,
      databasePath: pathname,
      env,
      schemaReady: stateDbCache.isMaxStateDatabaseSchemaReady(cached),
    });
    observeMaxDatabaseMaintenanceResource(cached.db);
    if (options.database) {
      stateDbCache.touchStateDatabase(cached);
    } else if (!existingSchema && deferredStateDatabases.has(cached.db)) {
      reconcileMaxStateSchemaPublication(options);
      if (
        getStateSchemaVersionAdmission(cached.db)?.userVersion === MAX_STATE_SCHEMA_VERSION
      ) {
        deferredStateDatabases.delete(cached.db);
      }
    }
    return cached;
  }
  let unpublished: MaxStateDatabase | undefined;
  try {
    const open = <T>(
      remaining: () => number,
      acquire: (params: Parameters<typeof openUnpublishedStateDatabase>[0]) => T,
    ) => {
      getMaxDatabaseMaintenanceScope()?.assertAdmission();
      stateDbCache.assertMaxStateDatabaseOpenAllowed(pathname);
      stateDbCache.assertMaxStateDatabaseFreshOpenAllowedAtPath(pathname, env);
      if (cached) {
        stateDbCache.closeStaleCachedMaxStateDatabase(cached);
      }
      return acquire({
        pathname,
        env,
        busyTimeoutMs: remaining(),
        lockFailureReporting,
        existingSchema,
        initializationAgentPaths: options.initializationAgentPaths,
        clientCredentialMigrationFromVersion: options.clientCredentialMigrationFromVersion,
        ensureSchema: (database, initialization, credentialCustody) =>
          ensureSchema(
            database,
            pathname,
            env,
            initialization,
            remaining(),
            false,
            undefined,
            credentialCustody,
          ),
        recordOpenFailure: recordMaxStateDatabaseOpenFailure,
      });
    };
    const acquire = <T>(read: (params: Parameters<typeof openUnpublishedStateDatabase>[0]) => T) =>
      remainingColdAdmissionTimeout
        ? open(remainingColdAdmissionTimeout, read)
        : withStateDatabaseColdAdmission({ databasePath: pathname, busyTimeoutMs }, (remaining) =>
            open(remaining, read),
          );
    unpublished = yield {
      run() {
        return acquire(openUnpublishedStateDatabase);
      },
      runAsync() {
        return acquire(openUnpublishedStateDatabaseAsync);
      },
    };
    resolveSqliteInspectionSignal(getAsyncWorkSignal())?.throwIfAborted();
    getMaxDatabaseMaintenanceScope()?.assertAdmission();
    if (!isPostgresSqlConnection(unpublished.db)) {
      setSqliteBusyTimeout(unpublished.db, busyTimeoutMs);
    }
  } catch (error) {
    if (lockFailureReporting === "report" || !isMaxStateWriteContentionError(error)) {
      stateDbCache.recordMaxStateDatabaseLifecycleOpenError(pathname, error);
    }
    if (unpublished) {
      const errors = stateDbCache.closeUnpublishedMaxStateDatabaseHandle(unpublished);
      if (errors.length > 0) {
        throw createSqliteLifecycleAggregateError(
          [error, ...errors],
          `Fresh Max state database open failed releasing access and closing its unpublished handle for ${pathname}.`,
          error,
        );
      }
    }
    throw error;
  }
  if (existingSchema) {
    recordExistingMaxStateSchemaDatabase(unpublished.db, pathname);
  }
  const database = stateDbCache.publishMaxStateDatabase(unpublished, env);
  try {
    if (
      !existingSchema &&
      readPublishedStateSchemaVersion(database.db) < MAX_STATE_SCHEMA_VERSION
    ) {
      deferredStateDatabases.add(database.db);
      reconcileMaxStateSchemaPublication(options);
    }
    return database;
  } catch (error) {
    if (database.db.isOpen && !isPostgresSqlConnection(database.db)) {
      setSqliteBusyTimeout(database.db, MAX_SQLITE_BUSY_TIMEOUT_MS);
    }
    throw error;
  }
}

export function openMaxStateDatabase(
  options: MaxStateDatabaseOptions = {},
): MaxStateDatabase {
  return openMaxStateDatabaseWithBusyTimeout(options);
}

export function reconcileMaxStateSchemaPublication(
  options: MaxStateDatabaseOptions = {},
): StateSchemaPublicationBlocker | undefined {
  if (isExistingMaxStateSchema(options.database?.path ?? resolveDatabasePath(options))) {
    return undefined;
  }
  const pending = withExistingMaxStateDatabaseReadOnly(({ db }) => {
    if (
      readPublishedStateSchemaVersion(db) >= MAX_STATE_SCHEMA_VERSION ||
      readStateSchemaContentVersion(db) < MAX_STATE_SCHEMA_VERSION
    ) {
      return undefined;
    }
    if (isPostgresSqlConnection(db)) {
      requireNativeDatabaseFile("postgres", "repair");
    }
    return { blocker: readStateSchemaPublicationBlocker(db) };
  }, options);
  if (!pending || pending.blocker) {
    return pending?.blocker;
  }
  const pathname = resolveDatabasePath(options);
  try {
    return withStateDatabaseSchemaMaintenance({ databasePath: pathname }, () =>
      runMaxStateWriteTransaction(
        ({ db }) => {
          if (isPostgresSqlConnection(db)) {
            requireNativeDatabaseFile("postgres", "repair");
          }
          const blocker = readStateSchemaPublicationBlocker(db);
          if (blocker) {
            return blocker;
          }
          assertMaxStateDatabaseForMaintenance(db, { pathname });
          markCurrentStateSchemaVersion(db);
          return undefined;
        },
        options,
        { operationLabel: "state.schema.publish" },
      ),
    );
  } catch (error) {
    if (error instanceof StateSchemaMutationConflictError) {
      return undefined;
    }
    throw error;
  }
}

export function runWithMaxStateBusyTimeout<T>(
  operation: (database: MaxStateDatabase) => T,
  options: MaxStateDatabaseOptions,
  busyTimeoutMs: number,
): T {
  if (
    isArtifactPreservingStateRead("agent", options.database?.path ?? resolveDatabasePath(options))
  ) {
    return operation(openMaxStateDatabaseWithBusyTimeout(options, busyTimeoutMs));
  }
  getMaxDatabaseMaintenanceScope()?.assertAdmission();
  const normalizedTimeoutMs = normalizeSqliteNonNegativeInteger(busyTimeoutMs, "busyTimeoutMs");
  const existing = options.database ?? getMaxStateDatabaseIfOpen(options);
  if (existing) {
    assertStateDatabaseSchemaAdmission(existing);
    const execute = () => {
      observeMaxDatabaseMaintenanceResource(existing.db);
      stateDbCache.touchStateDatabase(existing);
      return operation(existing);
    };
    if (isPostgresSqlConnection(existing.db)) {
      return execute();
    }
    return runWithSqliteBusyTimeout(existing.db, normalizedTimeoutMs, execute, {
      lockFailureReporting: "suppress",
    });
  }
  const opened = openMaxStateDatabaseWithBusyTimeout(options, normalizedTimeoutMs, "suppress");
  try {
    if (isPostgresSqlConnection(opened.db)) {
      return operation(opened);
    }
    return runWithSqliteBusyTimeout(opened.db, normalizedTimeoutMs, () => operation(opened), {
      lockFailureReporting: "suppress",
    });
  } finally {
    if (opened.db.isOpen && !isPostgresSqlConnection(opened.db)) {
      setSqliteBusyTimeout(opened.db, MAX_SQLITE_BUSY_TIMEOUT_MS);
    }
  }
}

export function runMaxStateWriteTransaction<T>(
  operation: (database: MaxStateDatabase) => T,
  options: MaxStateDatabaseOptions = {},
  transactionOptions: StateWriteTransactionOptions = {},
): T {
  if (
    isArtifactPreservingStateRead("agent", options.database?.path ?? resolveDatabasePath(options))
  ) {
    throw new Error("Programming error: shared-state write during artifact-preserving inspection.");
  }
  getMaxDatabaseMaintenanceScope()?.assertAdmission();
  const existing = options.database ?? getMaxStateDatabaseIfOpen(options);
  if (existing) {
    isExistingMaxStateSchema(existing.path, existing.db);
    if (options.database) {
      assertStateDatabaseAccessAllowed(existing.path);
    }
  }
  let database = existing;
  let callbackEntered = false;
  let committed: { database: MaxStateDatabase; value: T };
  const execute = (remaining?: () => number) => {
    const acquired =
      database ??
      openMaxStateDatabaseWithBusyTimeout(
        options,
        MAX_SQLITE_BUSY_TIMEOUT_MS,
        "report",
        remaining,
      );
    database = acquired;
    const write = () =>
      runManagedStateTransaction(
        acquired.db,
        () => {
          if (isPostgresSqlConnection(acquired.db)) {
            admitStateSchemaFacts(acquired.db, acquired.path);
          }
          assertStateDatabaseSchemaAdmission(acquired);
          if (!options.database) {
            getMaxStateDatabaseIfOpen(options);
          }
          assertMaxStateWriteAllowed({
            database: acquired.db,
            databasePath: acquired.path,
            env: options.env ?? process.env,
            schemaReady: stateDbCache.isMaxStateDatabaseSchemaReady(acquired),
          });
          observeMaxDatabaseMaintenanceResource(acquired.db);
          if (options.database) {
            stateDbCache.touchStateDatabase(acquired);
          }
          callbackEntered = true;
          return operation(acquired);
        },
        {
          databaseLabel: acquired.path,
          ...transactionOptions,
          ...(remaining ? { busyTimeoutMs: remaining() } : {}),
          operationLabel:
            transactionOptions.operationLabel ??
            captureSqliteReaderOwner()?.operation ??
            "state.write",
        },
      );
    const value = isPostgresSqlConnection(acquired.db)
      ? withPostgresSchemaAdmissionRetry(acquired.db, write, () => !callbackEntered)
      : write();
    return { database: acquired, value };
  };
  try {
    committed = existing
      ? execute()
      : withStateDatabaseColdAdmission(
          {
            databasePath: resolveDatabasePath(options),
            busyTimeoutMs: transactionOptions.busyTimeoutMs ?? MAX_SQLITE_BUSY_TIMEOUT_MS,
            canRetry() {
              if (
                callbackEntered ||
                (database && (!database.db.isOpen || database.db.isTransaction))
              ) {
                return false;
              }
              if (database) {
                assertTransactionUsable(database.db);
                if (!isPostgresSqlConnection(database.db)) {
                  invalidateSqliteSchemaFacts(database.db);
                }
                stateDbCache.closeMaxStateDatabaseByPath(database.path);
                database = undefined;
              }
              return true;
            },
          },
          execute,
        );
  } catch (error) {
    if (database) {
      stateDbCache.evictMaxStateDatabaseAfterCorruption(database, error);
    }
    throw error;
  }
  try {
    if (!isExistingMaxStateSchema(committed.database.path, committed.database.db)) {
      ensureMaxStatePermissions(committed.database.path, options.env ?? process.env);
    }
  } catch {}
  return committed.value;
}

function getMaxStateDatabaseIfOpen(
  options: MaxStateDatabaseOptions = {},
): MaxStateDatabase | undefined {
  const pathname = resolveDatabasePath(options);
  isExistingMaxStateSchema(pathname);
  const cached = stateDbCache.getCachedMaxStateDatabase(pathname);
  if (cached?.db.isOpen) {
    isExistingMaxStateSchema(cached.path, cached.db);
  }
  return cached?.db.isOpen ? cached : undefined;
}

export {
  clearMaxStateDatabaseOpenFailure,
  closeMaxStateDatabaseByPathAsync,
  closeMaxStateDatabase,
  closeMaxStateDatabaseAsync,
  isMaxStateDatabaseOpen,
  closeMaxStateDatabaseForTest,
} from "./max-state-db-cache.js";
