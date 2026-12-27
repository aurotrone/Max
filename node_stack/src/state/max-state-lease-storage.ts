import { setTimeout as sleep } from "node:timers/promises";
import { computeBackoff } from "../infra/backoff.js";
import { withEngineStoreAdmission } from "../infra/database-engine/admission-scope.js";
import { isStateDatabaseMaintenanceContention } from "../infra/gateway-state-owner-record.js";
import { captureStateDatabaseAccess } from "../infra/gateway-state-owner.js";
import { isPostgresSqlConnection, type EngineConnection } from "../infra/sql-connection.js";
import { prepareSqliteDatabaseScopedWriteRevisionForPath } from "../infra/sqlite-database-admission.js";
import { isSqliteLockError } from "../infra/sqlite-error-diagnostics.js";
import { extractSqliteTableSchema } from "../infra/sqlite-schema-sql.js";
import type { SqliteTransactionOptions } from "../infra/sqlite-transaction.js";
import type { DatabasePathIdentity } from "../infra/sqlite-worker-identity.js";
import { retainMaxStateDatabaseForIdle } from "./max-state-db-cache.js";
import {
  MAX_SQLITE_BUSY_TIMEOUT_MS,
  type MaxStateDatabase,
} from "./max-state-db-contract.js";
import { isStatePostgres } from "./max-state-db-engine.js";
import { runExistingMaxStateWriteTransaction } from "./max-state-db-existing-write.js";
import { withMaxStateDatabaseReadOnly } from "./max-state-db-readonly.js";
import {
  openMaxStateDatabase,
  runMaxStateWriteTransaction,
  runWithMaxStateBusyTimeout,
  type MaxStateDatabaseOptions,
} from "./max-state-db.js";
import { resolveDatabasePath } from "./max-state-db.paths.js";
import {
  createMaxStateLeaseLostError,
  toMaxStateLeaseVerificationError,
} from "./max-state-lease-error.js";
import {
  LEASE_CONTENTION_RETRY_MS,
  LEASE_CONTENTION_RETRY_TIMEOUT_MS,
} from "./max-state-lease-heartbeat-shared.js";
import {
  readMaxStateLeaseExpiry,
  readMaxStateLeaseLoss,
  releaseMaxStateLeaseInTransaction,
  renewMaxStateLeaseInTransaction,
  stateLeaseWriteScope,
} from "./max-state-lease-store.js";
import type { MaxStateLeaseIdentity } from "./max-state-lease.types.js";
import { getMaxDatabaseMaintenanceScope } from "./max-state-maintenance-context.js";
import { MAX_STATE_SCHEMA_SQL } from "./max-state-schema.js";
import type { MaxStateWorkerContext } from "./max-state-worker-context.types.js";

export type MaxStateLeaseNativeSource = {
  context: MaxStateWorkerContext;
  identity: DatabasePathIdentity;
  database?: MaxStateDatabase;
};

export type MaxStateLeaseDatabase = {
  scope: "shared";
  options?: MaxStateDatabaseOptions;
  schemaPolicy?: "existing";
};
const leaseSchema = ["schema_meta", "state_leases"]
  .map((table) =>
    extractSqliteTableSchema(MAX_STATE_SCHEMA_SQL, table, {
      endMarker: ") STRICT;",
      errorMessage: "Existing lease schema is unavailable.",
    }),
  )
  .join("\n");

export function prepareLeaseDatabase(database: MaxStateLeaseDatabase): void {
  if (database.schemaPolicy !== "existing") {
    runWithMaxStateBusyTimeout(() => undefined, database.options ?? {}, 0);
  }
}

export function resolveLeaseDatabasePath(database: MaxStateLeaseDatabase): string {
  return database.schemaPolicy === "existing"
    ? resolveDatabasePath(database.options)
    : openMaxStateDatabase(database.options).path;
}
function readLeaseDatabase<T>(
  database: MaxStateLeaseDatabase,
  operation: (db: EngineConnection) => T,
): T {
  return database.schemaPolicy === "existing"
    ? withMaxStateDatabaseReadOnly(({ db }) => operation(db), database.options)
    : operation(openMaxStateDatabase(database.options).db);
}

export function withLeaseWriteTransaction<T>(
  database: MaxStateLeaseDatabase,
  operationLabel: string,
  operation: (db: EngineConnection) => T,
  busyTimeoutMs = 0,
  singleStatement?: true,
): T {
  const transactionOptions = {
    operationLabel,
    busyTimeoutMs,
    beginLockFailureReporting: busyTimeoutMs === 0 ? "suppress" : undefined,
  } satisfies SqliteTransactionOptions;
  if (database.schemaPolicy === "existing") {
    return runExistingMaxStateWriteTransaction(
      ({ db }) => operation(db),
      database.options ?? {},
      { ...transactionOptions, schemaSql: leaseSchema },
    );
  }
  return withEngineStoreAdmission(() => {
    const stateDatabase = database.options?.database ?? openMaxStateDatabase(database.options);
    return runMaxStateWriteTransaction(
      ({ db }) => operation(db),
      { ...database.options, database: stateDatabase },
      {
        ...transactionOptions,
        singleStatement:
          singleStatement && !isPostgresSqlConnection(stateDatabase.db) ? true : undefined,
      },
    );
  });
}

export const STATE_LEASE_WRITE_BACKOFF = {
  initialMs: LEASE_CONTENTION_RETRY_MS,
  maxMs: 250,
  factor: 1.5,
  jitter: 0.25,
} as const;

export type MaxStateLeaseOwnerIdentity = MaxStateLeaseIdentity &
  Parameters<typeof createMaxStateLeaseLostError>[0] & { leaseLabel: string };

export function createMaxStateLeaseLostErrorFromDatabase(
  identity: MaxStateLeaseOwnerIdentity,
  database: MaxStateLeaseDatabase,
  cause?: unknown,
) {
  let loss;
  try {
    loss = readLeaseDatabase(database, (db) => readMaxStateLeaseLoss(db, identity));
  } catch {}
  return createMaxStateLeaseLostError(identity, cause, loss);
}

export function renewMaxStateLease(
  params: MaxStateLeaseOwnerIdentity & {
    database: MaxStateLeaseDatabase;
    operationLabel: string;
    leaseMs: number;
  },
): number {
  return withLeaseWriteTransaction(
    params.database,
    params.operationLabel === "state.lease" ? "state.lease.renew" : params.operationLabel,
    (db) => {
      const expiresAt = renewMaxStateLeaseInTransaction(db, params, params.leaseMs);
      if (expiresAt === undefined) {
        throw createMaxStateLeaseLostError(
          params,
          undefined,
          readMaxStateLeaseLoss(db, params),
        );
      }
      return expiresAt;
    },
  );
}

export function renewMaxStateLeaseForHandoff(
  params: Parameters<typeof renewMaxStateLease>[0],
): number {
  try {
    return renewMaxStateLease(params);
  } catch (error) {
    if (!isSqliteLockError(error)) {
      throw error;
    }
    return verifyMaxStateLeaseOwnership(params);
  }
}

function assertMaxStateLeaseOwnedInDatabase(
  database: EngineConnection,
  params: MaxStateLeaseOwnerIdentity,
): number {
  const expiresAt = readMaxStateLeaseExpiry(database, params);
  if (expiresAt === undefined) {
    throw createMaxStateLeaseLostError(
      params,
      undefined,
      readMaxStateLeaseLoss(database, params),
    );
  }
  return expiresAt;
}

export function verifyMaxStateLeaseOwnership(
  params: MaxStateLeaseOwnerIdentity & {
    database?: MaxStateLeaseDatabase;
    transaction?: EngineConnection;
  },
): number {
  try {
    if (params.transaction) {
      return assertMaxStateLeaseOwnedInDatabase(params.transaction, params);
    }
    const database = params.database;
    if (!database) {
      throw new Error("state lease ownership check requires a database");
    }
    const read = () =>
      readLeaseDatabase(database, (db) => assertMaxStateLeaseOwnedInDatabase(db, params));
    const maintenance = getMaxDatabaseMaintenanceScope();
    if (isStatePostgres() && maintenance?.ownsSchemaMaintenance) {
      maintenance.assertAdmission();
    }
    return withEngineStoreAdmission(read);
  } catch (error) {
    throw toMaxStateLeaseVerificationError(params, error);
  }
}

export async function prepareMaxStateLeaseVerification(
  native: MaxStateLeaseNativeSource | undefined,
  identity: MaxStateLeaseOwnerIdentity,
) {
  const opened = native?.database;
  if (!native || !opened || native.context.maintenanceScope || isPostgresSqlConnection(opened.db)) {
    return undefined;
  }
  const database = opened.db;
  const releaseIdle = retainMaxStateDatabaseForIdle(opened);
  let retained = false;
  try {
    const source = native.context;
    const access = await captureStateDatabaseAccess(source.admission.databasePath);
    const owner = access.processOwner;
    if (owner?.role !== "gateway") {
      return undefined;
    }
    const assertAccess = await access.prepareAccess();
    const revision = prepareSqliteDatabaseScopedWriteRevisionForPath(
      source.admission.databasePath,
      [stateLeaseWriteScope(identity)],
    );
    if (!revision) {
      return undefined;
    }
    let epoch: number | undefined;
    let expiresAt = 0;
    retained = true;
    return {
      verify() {
        source.admission.assertCurrent();
        owner.assertCurrent();
        assertAccess();
        const before = !database.isOpen || database.isTransaction ? undefined : revision.read();
        if (before !== undefined && before === epoch && Date.now() < expiresAt) {
          return;
        }
        epoch = undefined;
        const verifiedExpiry = verifyMaxStateLeaseOwnership({
          ...identity,
          transaction: database,
        });
        if (before !== undefined && before === revision.read()) {
          epoch = before;
          expiresAt = verifiedExpiry;
        }
      },
      release() {
        try {
          revision.release();
        } finally {
          releaseIdle();
        }
      },
    };
  } finally {
    if (!retained) {
      releaseIdle();
    }
  }
}

export function releaseMaxStateLease(
  params: MaxStateLeaseOwnerIdentity & {
    database: MaxStateLeaseDatabase;
    operationLabel: string;
  },
): void {
  withLeaseWriteTransaction(
    params.database,
    params.operationLabel === "state.lease" ? "state.lease.release" : params.operationLabel,
    (db) => releaseMaxStateLeaseInTransaction(db, params),
    0,
    true,
  );
}

export async function releaseMaxStateLeaseBestEffort(
  params: Parameters<typeof releaseMaxStateLease>[0],
  execute?: () => Promise<void>,
): Promise<void> {
  const startedAt = performance.now();
  let attempt = 0;
  while (true) {
    try {
      if (execute) {
        await execute();
      } else {
        releaseMaxStateLease(params);
      }
      return;
    } catch (error) {
      const now = performance.now();
      const lockContention = isSqliteLockError(error);
      const deadline =
        startedAt +
        (lockContention ? MAX_SQLITE_BUSY_TIMEOUT_MS : LEASE_CONTENTION_RETRY_TIMEOUT_MS);
      if ((!lockContention && !isStateDatabaseMaintenanceContention(error)) || now >= deadline) {
        if (execute || isStateDatabaseMaintenanceContention(error)) {
          throw error;
        }
        return;
      }
      attempt += 1;
      await sleep(Math.min(deadline - now, computeBackoff(STATE_LEASE_WRITE_BACKOFF, attempt)));
    }
  }
}
