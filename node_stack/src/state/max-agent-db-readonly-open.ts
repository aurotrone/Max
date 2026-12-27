import fs from "node:fs";
import type { DatabaseSync } from "node:sqlite";
import { isMainThread } from "node:worker_threads";
import { normalizeAgentId } from "@max/normalization-core/agent-id";
import { isDeletedAgentDatabasePath } from "../infra/agent-database-readers.js";
import { assertEngineStoreExecutionAllowed } from "../infra/database-engine/admission-scope.js";
import { observeConnection } from "../infra/database-engine/observation.js";
import { enableNodeSqliteKyselyStatementCache } from "../infra/kysely-sync-cache-state.js";
import { openNodeSqliteDatabase, resolveExistingSqliteFileUri } from "../infra/node-sqlite.js";
import type { EngineConnection } from "../infra/sql-connection.js";
import { sqlitePrimaryResultCode } from "../infra/sqlite-error-diagnostics.js";
import {
  admitSqliteSchema,
  getAdmittedSqliteSchemaFacts,
  runSqliteReadOperationSync,
} from "../infra/sqlite-schema-facts.js";
import { SqliteSchemaMismatchError } from "../infra/sqlite-schema-issues.js";
import { openSqliteReadOnlyDatabase } from "../infra/sqlite-snapshot-source.js";
import { runSqliteReadSnapshotSync } from "../infra/sqlite-transaction.js";
import { applySqlitePerformancePragmas } from "../infra/sqlite-wal.js";
import { resolveAgentCreationClaimAgentId } from "./agent-creation-claim.js";
import { prepareAgentDeletionJournalStatus } from "./agent-deletion-journal-status.js";
import { isArtifactPreservingStateRead } from "./artifact-preserving-state-reads.js";
import { loadMaxAgentCanonicalValidationReceipt } from "./max-agent-canonical-validation-receipt.js";
import { assertCanonicalSessionValidationSchema } from "./max-agent-canonical-validation-schema.js";
import { hasPendingAgentStartupColumns } from "./max-agent-db-additive-columns.js";
import type { MaxAgentDatabaseOptions } from "./max-agent-db-contract.js";
import { agentEngineInput, openAgentEngineStore } from "./max-agent-db-engine.js";
import { registerMaxAgentDatabaseIdentity } from "./max-agent-db-identity.js";
import {
  classifyMaxAgentDatabaseReadError,
  recordMaxAgentDatabaseReadOpenFailure,
} from "./max-agent-db-read-error.js";
import { registerMaxAgentDatabaseSyncResource } from "./max-agent-db-resources.js";
import {
  assertCanonicalAgentPersistenceVersion,
  assertExistingAgentSchemaOwner,
  assertSupportedAgentSchemaVersion,
  readExistingAgentSchemaMeta,
} from "./max-agent-db-schema-read.js";
import { revalidateAgentDatabaseTerminalOpen } from "./max-agent-db-terminal.js";
import {
  adoptMaxAgentDatabaseSchema,
  hasMaxAgentCanonicalValidation,
} from "./max-agent-db-validation-cache.js";
import {
  isIncognitoMaxAgentSqlitePath,
  resolveMaxAgentSqlitePath,
} from "./max-agent-db.paths.js";
import { readMaxDatabaseQuarantineFailure } from "./max-quarantine-store.js";
import { MAX_SQLITE_BUSY_TIMEOUT_MS } from "./max-state-db-contract.js";
import { resolveMaxStateSqlitePath } from "./max-state-db.paths.js";

export type MaxAgentReadOnlyDatabase = {
  agentId: string;
  db: EngineConnection;
  path: string;
};

export type MaxAgentReadOnlyDatabaseHandle = MaxAgentReadOnlyDatabase & {
  close: () => void;
};

export type MaxAgentDatabaseReadOnlyOpenResult =
  | { found: true; database: MaxAgentReadOnlyDatabaseHandle }
  | { found: false; reason: "database-missing" | "schema-missing" };

export type MaxAgentDatabaseReadOnlyResult<T> =
  | { found: true; value: T }
  | { found: false; reason: "database-missing" | "schema-missing" };

export function readMaxAgentDatabase<T>(
  database: MaxAgentReadOnlyDatabase,
  operation: (database: MaxAgentReadOnlyDatabase) => T,
): { found: true; value: T } | { found: false; reason: "schema-missing" } {
  try {
    return runSqliteReadOperationSync(database.db, () => {
      return hasAdmittedAgentReadOnlySchema(database)
        ? ({ found: true, value: operation(database) } as const)
        : ({ found: false, reason: "schema-missing" } as const);
    });
  } catch (error) {
    throw sqlitePrimaryResultCode(error) === 1
      ? classifyMaxAgentDatabaseReadError(database.db, error)
      : error;
  }
}

function hasAdmittedAgentReadOnlySchema(database: MaxAgentReadOnlyDatabase): boolean {
  const userVersion = assertSupportedAgentSchemaVersion(database.db, database.path);
  const schemaMeta = readExistingAgentSchemaMeta(database.db);
  assertCanonicalAgentPersistenceVersion(database.db, database.path, userVersion);
  if (!schemaMeta) {
    return false;
  }
  assertExistingAgentSchemaOwner(schemaMeta, database.agentId, database.path);
  assertCanonicalSessionValidationSchema(database.db);
  return true;
}

export function hasMaxAgentReadOnlySchema(
  database: MaxAgentReadOnlyDatabase,
  onAdmitted?: () => void,
): boolean {
  return runSqliteReadOperationSync(database.db, () => {
    if (!hasAdmittedAgentReadOnlySchema(database)) {
      return false;
    }
    onAdmitted?.();
    return true;
  });
}

export function readMaxAgentDatabaseSnapshot<T>(
  database: MaxAgentReadOnlyDatabase,
  operation: (database: MaxAgentReadOnlyDatabase) => T,
): MaxAgentDatabaseReadOnlyResult<T> {
  let result!: MaxAgentDatabaseReadOnlyResult<T>;
  runSqliteReadSnapshotSync(database.db, () => {
    result = readMaxAgentDatabase(database, operation);
    return result.found ? result.value : undefined;
  });
  return result;
}

export function withFreshMaxAgentDatabaseReadOnly<T>(
  operation: (database: MaxAgentReadOnlyDatabase) => T,
  options: MaxAgentDatabaseOptions,
  behavior: { allowExtension?: boolean; snapshot?: boolean } = {},
): MaxAgentDatabaseReadOnlyResult<T> {
  const opened = openMaxAgentDatabaseReadOnly(options, behavior);
  if (!opened.found) {
    return opened;
  }
  try {
    return behavior.snapshot
      ? readMaxAgentDatabaseSnapshot(opened.database, operation)
      : readMaxAgentDatabase(opened.database, operation);
  } finally {
    opened.database.close();
  }
}

export function openMaxAgentDatabaseReadOnly(
  options: MaxAgentDatabaseOptions,
  behavior: { allowExtension?: boolean; lifecycle?: "agent" } = {},
): MaxAgentDatabaseReadOnlyOpenResult {
  const engineInput = agentEngineInput();
  if (engineInput) {
    assertEngineStoreExecutionAllowed();
  }
  const agentId = normalizeAgentId(options.agentId);
  const pathname = resolveMaxAgentSqlitePath({ ...options, agentId });
  if (isIncognitoMaxAgentSqlitePath(pathname, { agentId, env: options.env })) {
    return { found: false, reason: "database-missing" };
  }
  if (isDeletedAgentDatabasePath(pathname)) {
    const statePath = resolveMaxStateSqlitePath(options.env ?? process.env);
    const creationAgentId = resolveAgentCreationClaimAgentId(agentId, statePath);
    if (
      !creationAgentId ||
      !isDeletedAgentDatabasePath(pathname, creationAgentId) ||
      prepareAgentDeletionJournalStatus(statePath, agentId)() !== "complete"
    ) {
      return { found: false, reason: "database-missing" };
    }
  }
  if (!fs.existsSync(pathname)) {
    return { found: false, reason: "database-missing" };
  }
  revalidateAgentDatabaseTerminalOpen(pathname);
  const persistedQuarantine = readMaxDatabaseQuarantineFailure("agent", pathname, {
    env: options.env,
  });
  if (persistedQuarantine) {
    recordMaxAgentDatabaseReadOpenFailure(persistedQuarantine);
    throw persistedQuarantine;
  }
  let db: DatabaseSync;
  try {
    db = engineInput
      ? openNodeSqliteDatabase(resolveExistingSqliteFileUri(pathname), {
          timeout: MAX_SQLITE_BUSY_TIMEOUT_MS,
        })
      : openSqliteReadOnlyDatabase(pathname, {
          timeout: MAX_SQLITE_BUSY_TIMEOUT_MS,
          ...(behavior.allowExtension ? { allowExtension: true } : {}),
        });
  } catch (error) {
    recordMaxAgentDatabaseReadOpenFailure(error);
    throw error;
  }
  let closed = false;
  let selected: EngineConnection = db;
  let unregister: (() => void) | undefined;
  const close = () => {
    if (closed) {
      return;
    }
    if (selected !== db && selected.isOpen) {
      selected.close();
    }
    if (db.isOpen) {
      db.close();
    }
    closed = true;
    unregister?.();
    unregister = undefined;
  };
  try {
    let database: MaxAgentReadOnlyDatabaseHandle;
    if (engineInput) {
      selected = openAgentEngineStore(
        db,
        agentId,
        pathname,
        true,
        (connection, error) => {
          selected = connection;
          throw error;
        },
        true,
      );
      registerMaxAgentDatabaseIdentity(selected);
      database = { agentId, db: selected, path: pathname, close };
    } else {
      observeConnection(db);
      enableNodeSqliteKyselyStatementCache(db);
      applySqlitePerformancePragmas(db, { databasePath: pathname });
      registerMaxAgentDatabaseIdentity(db);
      const privatePath = isArtifactPreservingStateRead("agent", pathname)
        ? db.location()
        : undefined;
      database = { agentId, db, path: privatePath ?? pathname, close };
      const hasSchema =
        adoptMaxAgentDatabaseSchema(database) ||
        runSqliteReadOperationSync(db, () => {
          admitSqliteSchema(db);
          if (!hasAdmittedAgentReadOnlySchema(database)) {
            return false;
          }
          const schema = getAdmittedSqliteSchemaFacts(database.db);
          if (schema && hasPendingAgentStartupColumns(schema.tableSql)) {
            throw new SqliteSchemaMismatchError(
              `Max agent database ${database.path} requires writable startup admission before session reads; restart the Gateway or run max doctor --fix.`,
            );
          }
          return true;
        });
      if (!hasSchema) {
        close();
        return { found: false, reason: "schema-missing" };
      }
      if (!isMainThread) {
        loadMaxAgentCanonicalValidationReceipt(database);
        hasMaxAgentCanonicalValidation(database);
      }
    }
    if (behavior.lifecycle === "agent") {
      unregister = registerMaxAgentDatabaseSyncResource({
        agentId,
        path: pathname,
        revoke: close,
        close,
      });
    }
    return { found: true, database };
  } catch (error) {
    close();
    recordMaxAgentDatabaseReadOpenFailure(error);
    throw error;
  }
}
