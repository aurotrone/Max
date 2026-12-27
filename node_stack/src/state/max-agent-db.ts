import path from "node:path";
import { isMainThread } from "node:worker_threads";
import { resolveStateDir } from "../config/paths.js";
import { assertEngineStoreExecutionAllowed } from "../infra/database-engine/admission-scope.js";
import { isGatewayExternallySupervised } from "../infra/gateway-supervision.js";
import { enableNodeSqliteKyselyStatementCache } from "../infra/kysely-sync.js";
import {
  openNodeSqliteDatabase,
  resolveExistingSqliteFileUri,
  supportsNodeSqliteExtensionLoading,
} from "../infra/node-sqlite.js";
import { registerProcessExitCleanup } from "../infra/process-exit-cleanup.js";
import {
  isPostgresSqlConnection,
  sqlPublicationAnchor,
  type EngineConnection,
} from "../infra/sql-connection.js";
import { readSqliteDatabaseIntegrityVerification } from "../infra/sqlite-database-admission.js";
import { quarantineOrphanedSqliteSidecars } from "../infra/sqlite-files.js";
import {
  isTerminalSqliteIntegrityError,
  type SqliteIntegrityDiagnostics,
  type SqliteIntegrityOperation,
} from "../infra/sqlite-integrity.js";
import { admitSqliteSchema } from "../infra/sqlite-schema-facts.js";
import {
  isSqliteSchemaVersionError,
  readSqliteWriterAppVersion,
} from "../infra/sqlite-user-version.js";
import { prepareSqliteDatabaseDirectory } from "../infra/sqlite-wal-filesystem.js";
import { createSqliteWalReclamationResult } from "../infra/sqlite-wal-reclamation.js";
import {
  configureSqliteConnectionPragmas,
  configureSqlitePreSchemaPragmas,
  type SqliteWalMaintenance,
} from "../infra/sqlite-wal.js";
import { SqliteWorkerOpenRefusedError } from "../infra/sqlite-worker-contract.js";
import { assertExistingDatabaseIdentity } from "../infra/sqlite-worker-identity.js";
import { requestSqliteWorkerOperationAdmission } from "../infra/sqlite-worker-operation-admission.js";
import { normalizeAgentId } from "../routing/session-key.js";
import { VERSION } from "../version.js";
import {
  assertAgentCreationClaimCurrent,
  registerAgentCreationClaimHandle,
  reserveAgentCreationClaimAdmission,
} from "./agent-creation-claim.js";
import {
  AgentDatabaseAdmissionError,
  assertAgentDatabaseAdmitted,
  classifyAgentDatabaseFailure,
} from "./agent-database-admission.js";
import {
  getAgentDeletionDatabaseCleanup,
  registerAgentDeletionDatabaseCleanup,
} from "./agent-deletion-cleanup.js";
import { assertCanonicalSessionValidationSchema } from "./max-agent-canonical-validation-schema.js";
import { createMaxAgentDatabaseAdmissionOwner } from "./max-agent-db-admission.js";
import {
  getMaxAgentDatabaseIfOpen,
  retainAgentDatabase,
} from "./max-agent-db-borrower.js";
import type {
  MaxAgentDatabase,
  MaxAgentDatabaseOptions,
  MaxAgentDatabaseRegistrationObserver,
  MaxAgentDatabaseRepairAdmission,
} from "./max-agent-db-contract.js";
import { agentEngineInput, openAgentEngineStore } from "./max-agent-db-engine.js";
import {
  assertMaxAgentDatabaseIdentity,
  registerMaxAgentDatabaseIdentity,
} from "./max-agent-db-identity.js";
import { readAgentDatabaseLeaseProvenance } from "./max-agent-db-lease-provenance.js";
import {
  hasAgentDatabaseMaintenanceAuthority,
  assertMaxAgentDatabaseLease,
  claimMaxAgentDatabaseLease,
  recordMaxAgentDatabaseAdmission,
  releaseMaxAgentDatabaseLease,
  type MaxAgentIntegrityVerificationReceiver,
  type prepareMaxAgentDatabaseWorkerLease,
} from "./max-agent-db-lease.js";
import {
  agentDatabaseLifecycle as cache,
  startAgentDatabaseOpenTiming,
  recordMaxAgentDatabaseOpenFailure,
  closeCachedMaxAgentDatabase,
  createAgentDatabaseScopeOwnedClose,
  closeMaintenanceAgentDatabase,
  closeMaxAgentDatabaseByPathAsync,
  closeMaxAgentDatabases,
  refreshAgentDatabaseIdleTimer,
  registerAgentDatabaseHandle,
  retainFailedAgentDatabaseClose,
  revokePendingAgentDatabaseOpen,
  type PendingAgentDatabaseOpen,
} from "./max-agent-db-lifecycle.js";
import { ensureMaxAgentDatabasePermissions } from "./max-agent-db-permissions.js";
import { closeIdleMaxAgentDatabaseReadOnly } from "./max-agent-db-readonly-scope.js";
import { hasRegisteredMaxAgentDatabasePath } from "./max-agent-db-registry-listing.js";
import { registerMaxAgentDatabase } from "./max-agent-db-registry.js";
import {
  assertAgentDatabaseResourceAdmission,
  matchesAgentDatabaseReadCandidatePath,
  type MaxAgentDatabaseReadCandidateResource,
} from "./max-agent-db-resources.js";
import { agentDatabaseIntegrityBeforeMutationSteps } from "./max-agent-db-schema-admission.js";
import {
  assertCanonicalAgentPersistenceVersion,
  assertCurrentAgentSchemaMetadata,
  assertExistingAgentSchemaOwner,
  assertSupportedAgentSchemaVersion,
  readExistingAgentSchemaMeta,
} from "./max-agent-db-schema-helpers.js";
import { ensureMaxAgentSchema } from "./max-agent-db-schema.js";
import { revalidateAgentDatabaseTerminalOpen } from "./max-agent-db-terminal.js";
import {
  adoptMaxAgentDatabaseValidation,
  adoptMaxAgentDatabaseSchema,
  getMaxAgentDatabaseValidation,
  invalidateMaxAgentDatabaseValidation,
  publishMaxAgentDatabaseSchema,
  hasRevokedMaxAgentDatabaseValidation,
  setMaxAgentDatabaseValidation,
} from "./max-agent-db-validation-cache.js";
import { resolveMaxAgentSqlitePath } from "./max-agent-db.paths.js";
import { registerMaxAgentWalMaintenance } from "./max-agent-db.wal.js";
import {
  clearMaxDatabaseQuarantine,
  readMaxDatabaseQuarantineFailure,
} from "./max-quarantine-store.js";
import { getMaxDatabaseMaintenanceScope } from "./max-state-db-async-lifecycle.js";
import type { MaxStateDatabaseOptions } from "./max-state-db-contract.js";
import { MAX_SQLITE_BUSY_TIMEOUT_MS } from "./max-state-db.js";
import { resolveMaxStateSqlitePath } from "./max-state-db.paths.js";

export {
  MAX_AGENT_SCHEMA_VERSION,
  type MaxAgentDatabase,
  type MaxAgentDatabaseOptions,
} from "./max-agent-db-contract.js";
export { deferMaxAgentPostCommitPublication } from "./max-agent-db-lifecycle.js";
export {
  listMaxRegisteredAgentDatabases,
  readMaxAgentDatabaseRegistryToken,
} from "./max-agent-db-registry.js";
export { ensureMaxAgentDatabaseSchema } from "./max-agent-db-schema.js";
export {
  isIncognitoMaxAgentSqlitePath,
  resolveIncognitoMaxAgentSqlitePath,
  resolveMaxAgentSqlitePath,
} from "./max-agent-db.paths.js";

export function clearMaxAgentDatabaseOpenFailure(
  pathname: string,
  options: MaxStateDatabaseOptions = {},
): boolean {
  const resolvedPath = path.resolve(pathname);
  const cleared = clearMaxDatabaseQuarantine(resolvedPath, { env: options.env });
  cache.terminal.clear(resolvedPath);
  return cleared;
}

export type { MaxAgentDatabaseWriteAdmission } from "./max-agent-db-admission.js";
export const {
  openMaxAgentDatabase,
  openMaxAgentDatabaseInWorker,
  runMaxAgentWriteTransaction,
  withMaxAgentDatabaseAsync,
  withMaxAgentDatabaseRuntime,
  withMaxAgentDatabaseRuntimeFromExecution,
  withMaxAgentDatabaseAdmission,
} = createMaxAgentDatabaseAdmissionOwner(openMaxAgentDatabaseSteps);

function* openMaxAgentDatabaseSteps(
  options: MaxAgentDatabaseOptions,
  pending?: PendingAgentDatabaseOpen,
  preparedLease?: ReturnType<typeof prepareMaxAgentDatabaseWorkerLease>,
  registrationObserver?: MaxAgentDatabaseRegistrationObserver,
  repairAdmission?: MaxAgentDatabaseRepairAdmission,
): SqliteIntegrityOperation<MaxAgentDatabase> {
  const engineInput = agentEngineInput();
  const integrityCheck = engineInput
    ? undefined
    : (repairAdmission?.integrityCheck ??
      getMaxDatabaseMaintenanceScope()?.sqliteIntegrityCheck);
  if (engineInput) {
    assertEngineStoreExecutionAllowed();
  }
  const agentId = normalizeAgentId(options.agentId);
  assertAgentDatabaseAdmitted(agentId, { env: options.env });
  const databaseOptions = { ...options, agentId };
  const pathname = resolveMaxAgentSqlitePath(databaseOptions);
  const existingIdentity = preparedLease?.existingIdentity ?? repairAdmission?.expectedIdentity;
  const assertCurrent = (database?: Pick<MaxAgentDatabase, "db" | "path">) => {
    repairAdmission?.assertCurrent?.();
    if (existingIdentity) {
      if (database) {
        assertMaxAgentDatabaseIdentity(database, existingIdentity);
      } else {
        assertExistingDatabaseIdentity(pathname, existingIdentity.key, existingIdentity.birthtime);
      }
    }
  };
  assertCurrent();
  assertAgentCreationClaimCurrent(databaseOptions);
  getAgentDeletionDatabaseCleanup(databaseOptions)?.assertCurrent();
  const opened = getMaxAgentDatabaseIfOpen(databaseOptions);
  if (opened) {
    assertCurrent(opened);
    if (preparedLease) {
      throw new Error("A prepared Worker lease cannot adopt an existing agent database handle");
    }
    if (pending?.workerPrepared) {
      adoptMaxAgentDatabaseSchema(opened, true, true);
    }
    return opened;
  }
  assertAgentDatabaseResourceAdmission({ agentId, path: pathname });
  if (!pending) {
    revokePendingAgentDatabaseOpen(pathname);
  }
  const cached = cache.databases.get(pathname);
  const allowExtension = !process.permission && supportsNodeSqliteExtensionLoading();
  if (!existingIdentity) {
    quarantineOrphanedSqliteSidecars(pathname);
  }
  revalidateAgentDatabaseTerminalOpen(pathname);
  const persistedFailure = readMaxDatabaseQuarantineFailure("agent", pathname, {
    env: databaseOptions.env,
  });
  if (persistedFailure) {
    recordMaxAgentDatabaseOpenFailure(pathname, persistedFailure);
    throw persistedFailure;
  }
  if (cached) {
    closeCachedMaxAgentDatabase(cached);
    cache.databases.delete(pathname);
    cache.failures.delete(pathname);
  }
  const leaseEnvironment = {
    ...(options.env ?? process.env),
    MAX_STATE_DIR: resolveStateDir(options.env ?? process.env),
    ...(isGatewayExternallySupervised(options.env ?? process.env)
      ? { MAX_SUPERVISOR_MODE: "external" }
      : {}),
  };
  if (
    preparedLease &&
    (preparedLease.receipt.agentId !== agentId || preparedLease.receipt.path !== pathname)
  ) {
    throw new Error("Prepared agent database lease belongs to another store");
  }
  let reuseIntegrity = false;
  let liveOwnerProvenance: string | undefined;
  const diagnostics: SqliteIntegrityDiagnostics = {};
  const validation = pending?.validation ?? preparedLease?.validation;
  const captureVerification: MaxAgentIntegrityVerificationReceiver = (
    runtimeIntegrityAllowed,
    admittedFileProvenance,
  ) => {
    reuseIntegrity = runtimeIntegrityAllowed;
    liveOwnerProvenance = admittedFileProvenance;
  };
  const releaseOptions = { env: leaseEnvironment, initializationAgentPaths: [pathname] };
  assertCurrent();
  const leaseId = preparedLease
    ? preparedLease.claim(captureVerification)
    : claimMaxAgentDatabaseLease(
        { agentId, path: pathname, env: leaseEnvironment },
        undefined,
        captureVerification,
      );
  if (pending) {
    pending.assertHeld = () =>
      assertMaxAgentDatabaseLease(leaseId, {
        agentId,
        path: pathname,
        env: leaseEnvironment,
      });
  }
  const finishPhase = startAgentDatabaseOpenTiming(
    agentId,
    pathname,
    pending ? "async" : "sync",
    diagnostics,
  );
  let openedDb: EngineConnection | undefined;
  let openedDatabase: MaxAgentDatabase | undefined;
  let openedWalMaintenance: SqliteWalMaintenance | undefined;
  let releaseCreationAdmission: (() => void) | undefined;
  try {
    assertCurrent();
    if (preparedLease && !isMainThread) {
      try {
        requestSqliteWorkerOperationAdmission({
          stage: "prepare",
          facts: { kind: "agent-validation-start", lease: preparedLease.receipt },
        });
      } catch (error) {
        throw new SqliteWorkerOpenRefusedError(error);
      }
    }
    if (!existingIdentity) {
      ensureMaxAgentDatabasePermissions(pathname, databaseOptions);
      prepareSqliteDatabaseDirectory(pathname);
    }
    closeIdleMaxAgentDatabaseReadOnly(pathname);
    const db = openNodeSqliteDatabase(
      existingIdentity ? resolveExistingSqliteFileUri(pathname) : pathname,
      { allowExtension, timeout: engineInput ? undefined : MAX_SQLITE_BUSY_TIMEOUT_MS },
    );
    openedDb = db;
    let selected: EngineConnection = db;
    registerMaxAgentDatabaseIdentity(db, resolveMaxStateSqlitePath(leaseEnvironment));
    assertCurrent({ db, path: pathname });
    if (existingIdentity) {
      ensureMaxAgentDatabasePermissions(pathname, databaseOptions);
    }
    db.enableLoadExtension(false);
    enableNodeSqliteKyselyStatementCache(db);
    if (preparedLease) {
      db.exec("PRAGMA temp_store = FILE");
    }
    finishPhase("open");
    const validationDatabase = { db, path: pathname, agentId };
    if (validation && !engineInput) {
      adoptMaxAgentDatabaseValidation(validationDatabase, validation);
    }
    let isValidatedReopen = Boolean(getMaxAgentDatabaseValidation(validationDatabase));
    const reuseAdmittedIntegrity =
      reuseIntegrity || (pending?.workerPrepared === true && pending.integrityRevoked !== true);
    let reusedSchema = false;
    let walMaintenance: SqliteWalMaintenance;
    try {
      if (engineInput) {
        if (pending) {
          releaseCreationAdmission = reserveAgentCreationClaimAdmission(
            pending,
            databaseOptions,
            async () => {
              await closeMaxAgentDatabaseByPathAsync(pathname, agentId);
            },
          );
        }
        selected = openAgentEngineStore(db, agentId, pathname, false, (connection, error) => {
          selected = openedDb = connection;
          throw error;
        });
        openedDb = selected;
        walMaintenance = {
          checkpoint: () => false,
          stop: async () => {},
          reclaimFreePages: createSqliteWalReclamationResult,
          close: () => true,
        };
        setMaxAgentDatabaseValidation({ db: selected, path: pathname, agentId });
        isValidatedReopen = true;
        reusedSchema = true;
      } else {
        reusedSchema = adoptMaxAgentDatabaseSchema(
          validationDatabase,
          reuseAdmittedIntegrity,
          pending?.workerPrepared,
        );
        if (!reusedSchema) {
          admitSqliteSchema(db, (userVersion) => {
            assertSupportedAgentSchemaVersion(db, pathname, userVersion);
          });
        }
        const existingSchema = readExistingAgentSchemaMeta(db);
        assertExistingAgentSchemaOwner(existingSchema, agentId, pathname);
        if (reusedSchema) {
          assertCurrentAgentSchemaMetadata(existingSchema, agentId, pathname);
        }
        if (pending) {
          releaseCreationAdmission = reserveAgentCreationClaimAdmission(
            pending,
            databaseOptions,
            async () => {
              await closeMaxAgentDatabaseByPathAsync(pathname, agentId);
            },
          );
        }
        diagnostics.integrityGateReason =
          preparedLease?.integrityRevoked === true ||
          pending?.integrityRevoked === true ||
          hasRevokedMaxAgentDatabaseValidation(pathname, validation)
            ? "revoked"
            : reuseIntegrity
              ? "no-proof"
              : "lease-class";
        let verification: { verifiedAt: number } | undefined;
        if (diagnostics.integrityGateReason === "revoked") {
          isValidatedReopen = false;
          reusedSchema = false;
        } else if (reuseIntegrity) {
          verification = readSqliteDatabaseIntegrityVerification(db);
        }
        const requiresCurrentVersionConvergence = yield* agentDatabaseIntegrityBeforeMutationSteps(
          db,
          agentId,
          pathname,
          {
            runtimeAdmission: true,
            diagnostics,
            verification,
            reuseRuntimeIntegrity:
              (isValidatedReopen && reuseAdmittedIntegrity) ||
              (diagnostics.integrityGateReason === "lease-class" &&
                liveOwnerProvenance !== undefined &&
                readAgentDatabaseLeaseProvenance(pathname) === liveOwnerProvenance),
            admittedSchema: reusedSchema,
            integrityCheck,
            integrityTables: repairAdmission?.integrityTables ?? [],
          },
        );
        assertCurrent(validationDatabase);
        if (!diagnostics.integrityGateOutcome || diagnostics.integrityGateOutcome === "cached") {
          delete diagnostics.integrityGateReason;
        }
        if (isValidatedReopen && (!existingSchema || requiresCurrentVersionConvergence)) {
          invalidateMaxAgentDatabaseValidation(pathname, "a reopen that must converge");
          isValidatedReopen = false;
        }
        assertCanonicalAgentPersistenceVersion(db, pathname);
        finishPhase("validation");
        configureSqlitePreSchemaPragmas(db, {
          busyTimeoutMs: MAX_SQLITE_BUSY_TIMEOUT_MS,
        });
        walMaintenance = configureSqliteConnectionPragmas(db, {
          busyTimeoutMs: MAX_SQLITE_BUSY_TIMEOUT_MS,
          autoCheckpointPages: 0,
          databaseLabel: `max-agent:${agentId}`,
          databasePath: pathname,
          foreignKeys: true,
          synchronous: "NORMAL",
        });
        openedWalMaintenance = walMaintenance;
        finishPhase("configuration");
        assertCurrent(validationDatabase);
        if (
          !existingSchema ||
          requiresCurrentVersionConvergence ||
          (!isValidatedReopen && readSqliteWriterAppVersion(db) !== VERSION)
        ) {
          ensureMaxAgentSchema(
            db,
            agentId,
            pathname,
            undefined,
            undefined,
            undefined,
            false,
            integrityCheck,
          );
        }
        finishPhase("schema");
        selected = openAgentEngineStore(db, agentId, pathname);
      }
    } catch (err) {
      if (diagnostics.integrityGateOutcome === "failed") {
        finishPhase("validation");
      }
      openedWalMaintenance?.close();
      if (selected.isOpen) {
        selected.close();
      }
      if (isPostgresSqlConnection(selected) && db.isOpen) {
        db.close();
      }
      const current = cache.databases.get(pathname);
      if (!current || current.db === db) {
        invalidateMaxAgentDatabaseValidation(pathname, "a failed open");
      }
      const refused = classifyAgentDatabaseFailure(agentId, pathname, err, databaseOptions);
      if (
        !(refused instanceof AgentDatabaseAdmissionError) &&
        err instanceof Error &&
        (isSqliteSchemaVersionError(err) || isTerminalSqliteIntegrityError(err))
      ) {
        recordMaxAgentDatabaseOpenFailure(pathname, err);
      }
      throw refused;
    }
    assertCurrent({ db: selected, path: pathname });
    ensureMaxAgentDatabasePermissions(pathname, databaseOptions);
    if (!reusedSchema) {
      admitSqliteSchema(db);
      assertCanonicalSessionValidationSchema(db);
    }
    const database = { agentId, db: selected, path: pathname, walMaintenance };
    openedDatabase = database;
    if (hasAgentDatabaseMaintenanceAuthority()) {
      throw new Error(
        "Agent database maintenance is in progress; retry after max doctor --fix completes.",
      );
    }
    registerAgentDeletionDatabaseCleanup(database, databaseOptions)?.registerClose(
      createAgentDatabaseScopeOwnedClose(database, "Agent deletion cleanup"),
    );
    registerAgentCreationClaimHandle(database, databaseOptions)?.registerClose(
      createAgentDatabaseScopeOwnedClose(database, "Agent creation claim"),
    );
    if (
      !isValidatedReopen ||
      !hasRegisteredMaxAgentDatabasePath(database, { env: options.env })
    ) {
      assertCurrent(database);
      registerMaxAgentDatabase(
        {
          agentId,
          path: pathname,
          env: options.env,
          schemaVersion: readExistingAgentSchemaMeta(selected)?.schemaVersion ?? undefined,
          admittedDb:
            integrityCheck === "quick" && diagnostics.integrityGateOutcome !== "pending"
              ? undefined
              : selected,
        },
        registrationObserver,
      );
    } else if (!reusedSchema) {
      publishMaxAgentDatabaseSchema(database);
    }
    cache.terminal.clear(pathname);
    cache.unregisterExitClose ??= registerProcessExitCleanup(closeMaxAgentDatabases);
    finishPhase("registration");
    registerAgentDatabaseHandle(database, leaseId, leaseEnvironment);
    assertCurrent(database);
    recordMaxAgentDatabaseAdmission(leaseId, {
      agentId,
      path: pathname,
      env: leaseEnvironment,
    });
    refreshAgentDatabaseIdleTimer(database);
    if (isMainThread) {
      registerMaxAgentWalMaintenance(database, leaseEnvironment);
    }
    getMaxDatabaseMaintenanceScope()?.own(database.db, "agent-handles", () =>
      closeMaintenanceAgentDatabase(database),
    );
    releaseCreationAdmission?.();
    return database;
  } catch (error) {
    const deferLeaseRelease =
      preparedLease !== undefined && !isMainThread && error instanceof SqliteWorkerOpenRefusedError;
    let closeError: unknown;
    if (openedDatabase) {
      try {
        closeCachedMaxAgentDatabase(openedDatabase);
      } catch (caught) {
        closeError = caught;
      }
    }
    if (openedDb && (openedDb.isOpen || sqlPublicationAnchor(openedDb).isOpen)) {
      const successor = cache.databases.get(pathname);
      if (pending && successor && successor.db !== openedDb) {
        const retainedDb = openedDb;
        retainFailedAgentDatabaseClose(agentId, pathname, () => {
          openedWalMaintenance?.close();
          if (retainedDb.isOpen) {
            retainedDb.close();
          }
          const anchor = sqlPublicationAnchor(retainedDb);
          if (isPostgresSqlConnection(retainedDb) && anchor.isOpen) {
            anchor.close();
          }
          releaseMaxAgentDatabaseLease(leaseId, releaseOptions);
        });
        throw error;
      }
      invalidateMaxAgentDatabaseValidation(pathname, "an open that retained its database");
      const retainedDatabase =
        openedDatabase ??
        ({
          agentId,
          db: openedDb,
          path: pathname,
          walMaintenance: openedWalMaintenance ?? {
            checkpoint: () => false,
            stop: async () => {},
            reclaimFreePages: createSqliteWalReclamationResult,
            close: () => false,
          },
        } satisfies MaxAgentDatabase);
      cache.databases.set(pathname, retainedDatabase);
      refreshAgentDatabaseIdleTimer(retainedDatabase);
      cache.leases.set(pathname, { leaseId, env: leaseEnvironment });
      cache.failures.set(pathname, closeError ?? error);
      getMaxDatabaseMaintenanceScope()?.own(retainedDatabase.db, "agent-handles", () =>
        closeMaintenanceAgentDatabase(retainedDatabase),
      );
      cache.unregisterExitClose ??= registerProcessExitCleanup(closeMaxAgentDatabases);
    } else if (!deferLeaseRelease) {
      const closeOutcome = error instanceof SqliteWorkerOpenRefusedError ? "read-only" : undefined;
      try {
        releaseMaxAgentDatabaseLease(leaseId, releaseOptions, closeOutcome);
      } catch (releaseError) {
        retainFailedAgentDatabaseClose(agentId, pathname, () =>
          releaseMaxAgentDatabaseLease(leaseId, releaseOptions, closeOutcome),
        );
        throw releaseError;
      }
    }
    throw closeError ?? error;
  }
}

export function borrowMaxAgentDatabase(options: MaxAgentDatabaseOptions): {
  db: EngineConnection;
  release: () => void;
} {
  const { db } = openMaxAgentDatabase(options);
  return { db, release: retainAgentDatabase(db) };
}

export function isMaxAgentDatabaseOpen(pathname: string): boolean {
  return cache.databases.get(path.resolve(pathname))?.db.isOpen === true;
}

export function retainMaxAgentDatabaseReadCandidates(
  candidates: readonly Pick<MaxAgentDatabaseReadCandidateResource, "path" | "scope">[],
  env: NodeJS.ProcessEnv,
): { databases: readonly MaxAgentDatabase[]; release: () => void } {
  const retained: Array<{ database: MaxAgentDatabase; release: () => void }> = [];
  const release = () => {
    for (const reader of retained.toReversed()) {
      reader.release();
    }
  };
  try {
    for (const database of cache.databases.values()) {
      if (
        !database.db.isOpen ||
        database.db.isTransaction ||
        !candidates.some((candidate) =>
          matchesAgentDatabaseReadCandidatePath(candidate, database.path),
        )
      ) {
        continue;
      }
      let admitted: MaxAgentDatabase | undefined;
      try {
        admitted = getMaxAgentDatabaseIfOpen({
          agentId: database.agentId,
          path: database.path,
          env,
        });
      } catch {
        continue;
      }
      if (admitted === database) {
        retained.push({ database, release: retainAgentDatabase(database.db) });
      }
    }
    return { databases: retained.map(({ database }) => database), release };
  } catch (error) {
    release();
    throw error;
  }
}

export {
  closeMaxAgentDatabaseByPath,
  closeMaxAgentDatabaseByPathAsync,
  closeMaxAgentDatabasesForTest,
  closeMaxAgentDatabasesAsync,
  settleMaxAgentDatabaseWorkerClose,
} from "./max-agent-db-lifecycle.js";

export { getMaxAgentDatabaseIfOpen } from "./max-agent-db-borrower.js";
export { inspectMaxAgentDatabaseOwner } from "./max-agent-db-owner-read.js";
