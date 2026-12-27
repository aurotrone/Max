import { requireNativeDatabaseFile } from "../infra/database-engine/physical-facts.js";
import {
  acquireStateDatabaseSchemaLease,
  assertStateDatabaseAccessAllowed,
} from "../infra/gateway-state-owner.js";
import { isGatewayExternallySupervised } from "../infra/gateway-supervision.js";
import {
  clearNodeSqliteKyselyCacheForDatabase,
  executeSqliteQuerySync,
  getNodeSqliteKysely,
} from "../infra/kysely-sync.js";
import { openNodeSqliteDatabase } from "../infra/node-sqlite.js";
import type { EngineConnection } from "../infra/sql-connection.js";
import { isPostgresSqlConnection } from "../infra/sql-connection.js";
import {
  MaxStateOwnershipMetadataError,
  runWithSqliteCleanup,
} from "../infra/sqlite-lifecycle-errors.js";
import { runSqliteImmediateTransactionSync } from "../infra/sqlite-transaction.js";
import { configureSqliteWalMaintenance, type SqliteWalMaintenance } from "../infra/sqlite-wal.js";
import { openAuroStateDatabaseCache } from "./max-state-db-cache.js";
import { MAX_SQLITE_BUSY_TIMEOUT_MS } from "./max-state-db-contract.js";
import { assertMaxStateDatabaseForMaintenance } from "./max-state-db-maintenance.js";
import type { DB as MaxStateKyselyDatabase } from "./max-state-db.generated.js";
import {
  openMaxStateDatabase,
  runMaxStateWriteTransaction,
  type MaxStateDatabaseOptions,
} from "./max-state-db.js";
import { resolveDatabasePath } from "./max-state-db.paths.js";
import {
  inspectMaxStateOwnershipFromDatabase,
  normalizeMaxStateManagerId,
  publishMaxStateOwnership,
  STATE_SUPERVISION_KEY,
  type MaxExternalStateOwnership,
} from "./max-state-ownership.js";

type MaxStateOwnershipOptions = Omit<MaxStateDatabaseOptions, "database" | "readOnly">;
type OwnershipDatabase = Pick<MaxStateKyselyDatabase, "config_machine_state">;

function requireOwnershipCheckpoint(
  walMaintenance: SqliteWalMaintenance,
  databasePath: string,
): void {
  if (!walMaintenance.checkpoint()) {
    throw new Error(
      `External ownership was committed for ${databasePath}, but its WAL checkpoint failed. Retry the same ownership claim before activating the supervisor.`,
    );
  }
}

function claimOwnershipRow(
  database: EngineConnection,
  databasePath: string,
  managerId: string,
  repairMalformed: boolean,
): MaxExternalStateOwnership {
  let current: MaxExternalStateOwnership | null = null;
  try {
    current = inspectMaxStateOwnershipFromDatabase(database, databasePath);
  } catch (error) {
    if (!repairMalformed || !(error instanceof MaxStateOwnershipMetadataError)) {
      throw error;
    }
  }
  if (current) {
    if (current.managerId !== managerId) {
      throw new Error(
        `Max shared state is already claimed by external manager ${current.managerId}; ` +
          `manager ${managerId} cannot replace that durable ownership.`,
      );
    }
    return current;
  }
  const ownership: MaxExternalStateOwnership = {
    version: 1,
    mode: "external",
    managerId,
    claimedAt: Date.now(),
  };
  const valueJson = JSON.stringify(ownership);
  const stateDb = getNodeSqliteKysely<OwnershipDatabase>(database);
  executeSqliteQuerySync(
    database,
    stateDb
      .insertInto("config_machine_state")
      .values({
        state_key: STATE_SUPERVISION_KEY,
        value_json: valueJson,
        updated_at_ms: ownership.claimedAt,
      })
      .onConflict((conflict) =>
        conflict.column("state_key").doUpdateSet({
          value_json: valueJson,
          updated_at_ms: ownership.claimedAt,
        }),
      ),
  );
  publishMaxStateOwnership(database, ownership);
  return ownership;
}

function repairMalformedOwnershipClaim(
  databasePath: string,
  managerId: string,
): MaxExternalStateOwnership {
  assertStateDatabaseAccessAllowed(databasePath);
  const existing = openAuroStateDatabaseCache.getMaxStateDatabaseIfOpenAtPath(databasePath);
  const database = existing?.db ?? openNodeSqliteDatabase(databasePath);
  if (isPostgresSqlConnection(database)) {
    requireNativeDatabaseFile("postgres", "repair");
  }
  let walMaintenance: SqliteWalMaintenance | undefined;
  try {
    database.exec(`PRAGMA busy_timeout = ${MAX_SQLITE_BUSY_TIMEOUT_MS};`);
    assertMaxStateDatabaseForMaintenance(database, { pathname: databasePath });
    walMaintenance =
      existing?.walMaintenance ??
      configureSqliteWalMaintenance(database, {
        busyTimeoutMs: MAX_SQLITE_BUSY_TIMEOUT_MS,
        checkpointIntervalMs: 0,
        checkpointMode: "TRUNCATE",
        databaseLabel: "Max shared state ownership",
        databasePath,
      });
    const ownership = runSqliteImmediateTransactionSync(
      database,
      () => {
        assertStateDatabaseAccessAllowed(databasePath);
        return claimOwnershipRow(database, databasePath, managerId, true);
      },
      {
        busyTimeoutMs: MAX_SQLITE_BUSY_TIMEOUT_MS,
        databaseLabel: databasePath,
        operationLabel: "state.ownership.repair",
      },
    );
    requireOwnershipCheckpoint(walMaintenance, databasePath);
    return ownership;
  } finally {
    if (!existing) {
      walMaintenance?.close({ checkpointMode: "PASSIVE" });
      clearNodeSqliteKyselyCacheForDatabase(database);
      database.close();
    }
  }
}

export function claimMaxStateOwnership(
  managerId: string,
  options: MaxStateOwnershipOptions = {},
): MaxExternalStateOwnership {
  const env = options.env ?? process.env;
  if (!isGatewayExternallySupervised(env)) {
    throw new Error(
      "Claiming external shared-state ownership requires MAX_SUPERVISOR_MODE=external.",
    );
  }
  const normalizedManagerId = normalizeMaxStateManagerId(managerId);
  const lease = acquireStateDatabaseSchemaLease(resolveDatabasePath(options), {
    busyTimeoutMs: 0,
  });
  return runWithSqliteCleanup(lease, "shared-state ownership claim", () =>
    lease.run(() => {
      try {
        const database = openMaxStateDatabase(options);
        const ownership = runMaxStateWriteTransaction(
          ({ db, path: databasePath }) =>
            claimOwnershipRow(db, databasePath, normalizedManagerId, false),
          { ...options, database },
          { operationLabel: "state.ownership.claim" },
        );
        requireOwnershipCheckpoint(database.walMaintenance, database.path);
        return ownership;
      } catch (error) {
        if (!(error instanceof MaxStateOwnershipMetadataError)) {
          throw error;
        }
        const ownership = repairMalformedOwnershipClaim(
          resolveDatabasePath(options),
          normalizedManagerId,
        );
        openMaxStateDatabase(options);
        return ownership;
      }
    }),
  );
}
