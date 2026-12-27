import { statSync } from "node:fs";
import path from "node:path";
import { executeSqliteQuerySync, getNodeSqliteKysely } from "../infra/kysely-sync.js";
import { resolveIdentityPathViaExistingAncestorSync } from "../infra/path-existence.js";
import type { EngineConnection } from "../infra/sql-connection.js";
import { stageSqliteTransactionState } from "../infra/sqlite-post-commit.js";
import {
  assertAgentDeletionPathFence,
  prepareAgentDeletionPathFence,
} from "./agent-deletion-journal.js";
import {
  MAX_AGENT_SCHEMA_VERSION,
  type MaxAgentDatabaseRegistrationObserver,
} from "./max-agent-db-contract.js";
import {
  emitMaxAgentDatabaseRegistryChange,
  recordMaxAgentDatabaseRegistryMutation,
} from "./max-agent-db-registry-listing.js";
import {
  adoptMaxAgentDatabaseSchema,
  invalidateMaxAgentDatabaseValidation,
  invalidateMaxAgentDatabaseValidationsForAgent,
  setMaxAgentDatabaseValidation,
} from "./max-agent-db-validation-cache.js";
import {
  isPersistentMaxAgentDatabasePath,
  isSameMaxAgentDatabasePath,
} from "./max-agent-db.paths.js";
import { requireMaxStateDatabaseIdentity } from "./max-state-db-cache.js";
import type { MaxStateDatabase } from "./max-state-db-contract.js";
import type { DB as MaxStateKyselyDatabase } from "./max-state-db.generated.js";
import { runMaxStateWriteTransaction } from "./max-state-db.js";
import {
  resolveMaxAgentDatabaseStoredPath,
  resolveMaxRegisteredAgentDatabasePath,
} from "./max-state-db.paths.js";

export {
  inspectMaxRegisteredAgentDatabases,
  listMaxRegisteredAgentDatabases,
  readMaxAgentDatabaseRegistryToken,
} from "./max-agent-db-registry-listing.js";

type MaxAgentRegistryDatabase = Pick<MaxStateKyselyDatabase, "agent_databases">;

function resolveRegisteredAgentDatabaseStoredPath(
  database: MaxStateDatabase,
  params: { agentId: string; path: string },
): string {
  const storedPath = resolveMaxAgentDatabaseStoredPath(database.path, params.path);
  if (params.path !== resolveIdentityPathViaExistingAncestorSync(params.path)) {
    return storedPath;
  }
  const db = getNodeSqliteKysely<MaxAgentRegistryDatabase>(database.db);
  const { rows } = executeSqliteQuerySync(
    database.db,
    db.selectFrom("agent_databases").select("path").where("agent_id", "=", params.agentId),
  );
  return rows.some((row) => row.path === storedPath)
    ? storedPath
    : (rows.find((row) =>
        isSameMaxAgentDatabasePath(
          resolveMaxRegisteredAgentDatabasePath(database.path, row.path),
          params.path,
        ),
      )?.path ?? storedPath);
}

export function registerMaxAgentDatabase(
  params: {
    agentId: string;
    path: string;
    env?: NodeJS.ProcessEnv;
    schemaVersion?: number;
    admittedDb?: EngineConnection;
  },
  observer?: MaxAgentDatabaseRegistrationObserver,
): void {
  if (!isPersistentMaxAgentDatabasePath(params.path, params.env)) {
    if (params.admittedDb) {
      setMaxAgentDatabaseValidation({ ...params, db: params.admittedDb });
    }
    return;
  }
  const deletionFence = prepareAgentDeletionPathFence(
    { agentId: params.agentId, path: params.path },
    { env: params.env },
  );
  let sizeBytes: number | null = null;
  try {
    sizeBytes = statSync(params.path).size;
  } catch {
    sizeBytes = null;
  }
  const lastSeenAt = Date.now();
  observer?.starting?.();
  runMaxStateWriteTransaction(
    (database) => {
      assertAgentDeletionPathFence(database, deletionFence);
      const storedPath = resolveRegisteredAgentDatabaseStoredPath(database, params);
      const db = getNodeSqliteKysely<MaxAgentRegistryDatabase>(database.db);
      executeSqliteQuerySync(
        database.db,
        db
          .insertInto("agent_databases")
          .values({
            agent_id: params.agentId,
            path: storedPath,
            schema_version: params.schemaVersion ?? MAX_AGENT_SCHEMA_VERSION,
            last_seen_at: lastSeenAt,
            size_bytes: sizeBytes,
          })
          .onConflict((conflict) =>
            conflict.columns(["agent_id", "path"]).doUpdateSet({
              schema_version: params.schemaVersion ?? MAX_AGENT_SCHEMA_VERSION,
              last_seen_at: lastSeenAt,
              size_bytes: sizeBytes,
            }),
          ),
      );
      recordMaxAgentDatabaseRegistryMutation(database, "upsert", [params]);
      const onCommitted = observer?.committed;
      if (onCommitted) {
        const receipt = Object.freeze({
          agentId: params.agentId,
          agentPath: params.path,
          stateDatabasePath: database.path,
          stateDatabaseIdentity: requireMaxStateDatabaseIdentity(database).key,
        });
        if (
          !stageSqliteTransactionState(database.db, {
            stage() {},
            rollback() {},
            commit: () => onCommitted(receipt),
          })
        ) {
          throw new Error(
            "Agent registration requires its canonical transaction publication scope",
          );
        }
      }
      emitMaxAgentDatabaseRegistryChange(params.agentId, database.db);
    },
    { env: params.env, initializationAgentPaths: [params.path] },
  );
  if (params.admittedDb) {
    const database = { ...params, db: params.admittedDb };
    if (!adoptMaxAgentDatabaseSchema(database)) {
      setMaxAgentDatabaseValidation(database);
    }
  } else {
    invalidateMaxAgentDatabaseValidation(
      params.path,
      "registration without an admitted connection",
    );
  }
}

export function unregisterMaxAgentDatabase(params: {
  agentId: string;
  path: string;
  env?: NodeJS.ProcessEnv;
}): void {
  runMaxStateWriteTransaction(
    (database) => {
      const storedPath = resolveRegisteredAgentDatabaseStoredPath(database, params);
      const matchingPaths = [...new Set([storedPath, params.path, path.resolve(params.path)])];
      const db = getNodeSqliteKysely<MaxAgentRegistryDatabase>(database.db);
      executeSqliteQuerySync(
        database.db,
        db
          .deleteFrom("agent_databases")
          .where("agent_id", "=", params.agentId)
          .where("path", "in", matchingPaths),
      );
      recordMaxAgentDatabaseRegistryMutation(database, "remove", [params]);
      emitMaxAgentDatabaseRegistryChange(params.agentId, database.db);
    },
    { env: params.env, initializationAgentPaths: [params.path] },
  );
  invalidateMaxAgentDatabaseValidation(params.path, "agent database unregistration");
}

export function unregisterMaxAgentDatabases(params: {
  agentId: string;
  env?: NodeJS.ProcessEnv;
  database?: MaxStateDatabase;
}): void {
  const options = {
    env: params.env,
    ...(params.database ? { database: params.database, path: params.database.path } : {}),
  };
  const removedPaths = runMaxStateWriteTransaction((database) => {
    const db = getNodeSqliteKysely<MaxAgentRegistryDatabase>(database.db);
    const removed = executeSqliteQuerySync(
      database.db,
      db.deleteFrom("agent_databases").where("agent_id", "=", params.agentId).returning("path"),
    );
    recordMaxAgentDatabaseRegistryMutation(
      database,
      "remove",
      removed.rows.map((row) => ({
        agentId: params.agentId,
        path: resolveMaxRegisteredAgentDatabasePath(database.path, row.path),
      })),
    );
    emitMaxAgentDatabaseRegistryChange(params.agentId, database.db);
    return removed.rows.map((row) =>
      resolveMaxRegisteredAgentDatabasePath(database.path, row.path),
    );
  }, options);
  invalidateMaxAgentDatabaseValidationsForAgent(params.agentId, removedPaths);
}
