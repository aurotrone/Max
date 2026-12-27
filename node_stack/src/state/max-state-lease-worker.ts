import { hostname } from "node:os";
import { isDeepStrictEqual } from "node:util";
import { isRecord } from "@max/normalization-core/record-coerce";
import { readGatewayLockProcessNamespace } from "../infra/gateway-lock-payload.js";
import { isPostgresSqlConnection, type EngineConnection } from "../infra/sql-connection.js";
import { stageSqliteTransactionState } from "../infra/sqlite-post-commit.js";
import {
  SQLITE_WORKER_ADMISSION_DEADLINE_MS,
  type SqliteWorkerCommand,
} from "../infra/sqlite-worker-contract.js";
import { assertExistingDatabaseIdentity } from "../infra/sqlite-worker-identity.js";
import {
  requestSqliteWorkerOperationAdmission,
  takeSqliteWorkerOperationAdmissionAttachment,
} from "../infra/sqlite-worker-operation-admission.js";
import { getSqliteWorkerStateContext } from "../infra/sqlite-worker-state-context.js";
import { getFileLockProcessStartTime } from "../shared/pid-alive.js";
import {
  MAX_SQLITE_BUSY_TIMEOUT_MS,
  type MaxStateDatabase,
} from "./max-state-db-contract.js";
import type { MaxStateLeaseLifecycleOperations } from "./max-state-lease-context.js";
import {
  createMaxStateLeaseLostError,
  MaxStateLeaseError,
} from "./max-state-lease-error.js";
import { leaseHeartbeatState } from "./max-state-lease-heartbeat-shared.js";
import {
  verifyMaxStateLeaseOwnership,
  withLeaseWriteTransaction,
} from "./max-state-lease-storage.js";
import {
  acquireMaxStateLeaseInTransaction,
  reclaimDeadMaxStateLeaseInTransaction,
  releaseMaxStateLeaseInTransaction,
  renewMaxStateLeaseInTransaction,
  readMaxStateLeaseLoss,
} from "./max-state-lease-store.js";
import type { MaxStateLeaseIdentity } from "./max-state-lease.types.js";

function takeLeaseExpiryObservation(identity: MaxStateLeaseIdentity): BigInt64Array {
  const attachment = takeSqliteWorkerOperationAdmissionAttachment();
  if (
    !isRecord(attachment) ||
    attachment.kind !== "state-lease-expiry" ||
    !isDeepStrictEqual(attachment.identity, identity) ||
    !(attachment.observation instanceof SharedArrayBuffer) ||
    attachment.observation.byteLength !==
      (leaseHeartbeatState.ownerFence + 1) * BigInt64Array.BYTES_PER_ELEMENT
  ) {
    throw new Error("State lease worker requires its original expiry observation attachment");
  }
  return new BigInt64Array(attachment.observation);
}

function publishLeaseExpiryObservation(shared: BigInt64Array, expiresAt: bigint): void {
  if (Atomics.load(shared, leaseHeartbeatState.status) === leaseHeartbeatState.starting) {
    Atomics.store(shared, leaseHeartbeatState.expiresAt, expiresAt);
  }
}

function stageLeaseExpiryObservation(
  db: EngineConnection,
  shared: BigInt64Array,
  expiresAt: number | undefined,
): void {
  const value = BigInt(expiresAt ?? 0);
  if (
    !stageSqliteTransactionState(db, {
      commit() {
        publishLeaseExpiryObservation(shared, value);
      },
    })
  ) {
    throw new Error("State lease expiry observation requires a coordinated transaction");
  }
}

function readOwnedLeaseExpiry(
  database: EngineConnection,
  identity: MaxStateLeaseIdentity,
): number {
  return verifyMaxStateLeaseOwnership({
    ...identity,
    leaseLabel: "state lease",
    transaction: database,
  });
}

function assertMaxStateLeaseWorkerOwned(
  database: EngineConnection,
  identity: MaxStateLeaseIdentity,
  purpose: "write" | "verify" | "renew" = "write",
  stage: "transaction" | "commit" = "transaction",
  domainFacts?: unknown,
): number {
  const expiresAt = readOwnedLeaseExpiry(database, identity);
  requestSqliteWorkerOperationAdmission({
    stage,
    ...(purpose === "renew" && !isPostgresSqlConnection(database)
      ? { deadlineMs: SQLITE_WORKER_ADMISSION_DEADLINE_MS }
      : {}),
    facts: {
      kind: purpose === "write" ? "state-lease" : `state-lease-${purpose}`,
      identity,
      expiresAt,
      ...(domainFacts === undefined ? {} : { domainFacts }),
    },
  });
  return readOwnedLeaseExpiry(database, identity);
}

export function assertMaxStateLeaseWorkerOwnedInTransaction(
  database: EngineConnection,
  identity: MaxStateLeaseIdentity,
  purpose: "write" | "verify" | "renew" = "write",
  stage: "transaction" | "commit" = "transaction",
  domainFacts?: unknown,
): number {
  if (!database.isTransaction) {
    throw new Error("State lease worker ownership requires an active transaction");
  }
  return assertMaxStateLeaseWorkerOwned(database, identity, purpose, stage, domainFacts);
}

export function assertMaxStateLeasesWorkerOwnedInTransaction(
  database: EngineConnection,
  identities: readonly MaxStateLeaseIdentity[],
  stage: "transaction" | "commit" = "transaction",
): void {
  if (!database.isTransaction) {
    throw new Error("State lease worker ownership requires an active transaction");
  }
  const keys = new Set(identities.map(({ scope, key }) => JSON.stringify([scope, key])));
  if (identities.length === 0 || keys.size !== identities.length) {
    throw new Error("State lease worker transaction requires distinct live leases");
  }
  const leases = identities.map((identity) => ({
    identity,
    expiresAt: readOwnedLeaseExpiry(database, identity),
  }));
  requestSqliteWorkerOperationAdmission({ stage, facts: { kind: "state-leases", leases } });
  for (const identity of identities) {
    readOwnedLeaseExpiry(database, identity);
  }
}

export function acquireMaxStateLeaseInWorker(
  input: MaxStateLeaseLifecycleOperations["stateLease.acquire"]["input"],
  databasePath: string,
  open: () => MaxStateDatabase,
) {
  const { identity, leaseMs, operationLabel, schemaPolicy } = input;
  const shared = input.observeExpiry ? takeLeaseExpiryObservation(identity) : undefined;
  const payloadJson = input.processBound
    ? JSON.stringify({
        owner: {
          pid: process.pid,
          host: hostname(),
          startedAt: getFileLockProcessStartTime(
            process.pid,
            getSqliteWorkerStateContext().environment,
          ),
          processNamespace: readGatewayLockProcessNamespace(),
        },
      })
    : null;
  try {
    return withLeaseWriteTransaction(
      {
        scope: "shared",
        schemaPolicy,
        options: {
          ...(schemaPolicy === "existing" ? {} : { database: open() }),
          path: databasePath,
          env: getSqliteWorkerStateContext().environment,
        },
      },
      operationLabel === "state.lease" ? "state.lease.acquire" : operationLabel,
      (db) => {
        const facts = { kind: "state-lease-acquire", identity };
        requestSqliteWorkerOperationAdmission({ stage: "transaction", facts });
        reclaimDeadMaxStateLeaseInTransaction(db, identity);
        const result = acquireMaxStateLeaseInTransaction(db, identity, leaseMs, payloadJson);
        requestSqliteWorkerOperationAdmission({ stage: "commit", facts });
        if (shared && result.kind === "acquired") {
          stageLeaseExpiryObservation(db, shared, result.expiresAt);
        }
        return result;
      },
      MAX_SQLITE_BUSY_TIMEOUT_MS,
    );
  } catch (cause) {
    throw new MaxStateLeaseError("State lease acquisition could not complete", {
      code: "MAX_STATE_LEASE_STORAGE_FAILED",
      cause,
    });
  }
}

export function executeMaxStateLeaseCommand(
  command: SqliteWorkerCommand<Omit<MaxStateLeaseLifecycleOperations, "stateLease.acquire">>,
  database: MaxStateDatabase,
): number | void {
  if (command.type === "stateLease.verify") {
    const shared = takeLeaseExpiryObservation(command.input.identity);
    const expiresAt = assertMaxStateLeaseWorkerOwned(
      database.db,
      command.input.identity,
      "verify",
    );
    publishLeaseExpiryObservation(shared, BigInt(expiresAt));
    return expiresAt;
  }
  const singleStatement =
    command.type === "stateLease.release" && !isPostgresSqlConnection(database.db);
  const shared =
    command.type === "stateLease.renew"
      ? takeLeaseExpiryObservation(command.input.identity)
      : undefined;
  return withLeaseWriteTransaction(
    {
      scope: "shared",
      options: { database, path: database.path, env: getSqliteWorkerStateContext().environment },
    },
    command.input.operationLabel !== "state.lease"
      ? command.input.operationLabel
      : command.type === "stateLease.renew"
        ? "state.lease.renew"
        : "state.lease.release",
    (db) => {
      if (command.type === "stateLease.renew") {
        assertMaxStateLeaseWorkerOwnedInTransaction(db, command.input.identity, "renew");
        const expiresAt = renewMaxStateLeaseInTransaction(
          db,
          command.input.identity,
          command.input.leaseMs,
        );
        if (expiresAt === undefined) {
          throw createMaxStateLeaseLostError(
            command.input.identity,
            undefined,
            readMaxStateLeaseLoss(db, command.input.identity),
          );
        }
        assertMaxStateLeaseWorkerOwnedInTransaction(
          db,
          command.input.identity,
          "renew",
          "commit",
        );
        if (shared) {
          stageLeaseExpiryObservation(db, shared, expiresAt);
        }
        return expiresAt;
      }
      const facts = { kind: "state-lease-release", identity: command.input.identity };
      requestSqliteWorkerOperationAdmission({
        stage: singleStatement ? "commit" : "transaction",
        facts,
      });
      assertExistingDatabaseIdentity(database.path, command.input.databaseIdentity);
      releaseMaxStateLeaseInTransaction(db, command.input.identity);
      if (!singleStatement) {
        requestSqliteWorkerOperationAdmission({ stage: "commit", facts });
        assertExistingDatabaseIdentity(database.path, command.input.databaseIdentity);
      }
      return undefined;
    },
    0,
    singleStatement ? true : undefined,
  );
}
