import { throwSqliteLifecycleErrors } from "../infra/sqlite-lifecycle-errors.js";
import {
  createSqliteWorkerWriteAdmission,
  runSqliteWorkerStoreOperation,
  type SqliteWorkerStore,
} from "../infra/sqlite-worker-store.js";
import { openMaxStateDatabase } from "./max-state-db.js";
import type {
  MaxStateLeaseLifecycleOperations,
  MaxStateLeasePreparedCommand,
} from "./max-state-lease-context.js";
import { MaxStateLeaseError } from "./max-state-lease-error.js";
import { leaseHeartbeatState } from "./max-state-lease-heartbeat-shared.js";
import { startMaxStateLeaseTimer } from "./max-state-lease-heartbeat.js";
import {
  resolveLeaseDatabasePath,
  type MaxStateLeaseDatabase,
  type MaxStateLeaseNativeSource,
} from "./max-state-lease-storage.js";
import type {
  createMaxStateLeaseWorkerOwner,
  WorkerLeaseScope,
} from "./max-state-lease-worker-owner.js";
import type {
  MaxStateLeaseAcquisition,
  MaxStateLeaseIdentity,
} from "./max-state-lease.types.js";
import { captureMaxStateWorkerContext } from "./max-state-worker-context.js";
import type { MaxStateWorkerContext } from "./max-state-worker-context.types.js";

export function loadMaxStateLeaseWorkerStore() {
  return import("./max-state-worker-store.js");
}

export async function acquireLease(
  database: MaxStateLeaseDatabase,
  input: {
    identity: MaxStateLeaseIdentity;
    leaseMs: number;
    operationLabel: string;
    processBound?: boolean;
    prepareCommand?: MaxStateLeasePreparedCommand;
  },
  assertCurrent: () => void,
  signal?: AbortSignal,
  captureSource?: (source: MaxStateLeaseNativeSource) => void,
) {
  if (database.options?.readOnly) {
    throw new Error("State lease acquisition requires writable storage");
  }
  if (database.schemaPolicy === "existing" && database.options?.database) {
    throw new Error("Existing-state writes require their own tracked writable connection.");
  }
  const opened =
    database.schemaPolicy === "existing" ? undefined : openMaxStateDatabase(database.options);
  const context = captureMaxStateWorkerContext({
    ...database.options,
    path: opened?.path ?? resolveLeaseDatabasePath(database),
  });
  const sourceIdentity = Object.freeze({ ...context.admission.identity });
  const assertAdmission = () => {
    context.admission.assertCurrent();
    assertCurrent();
    if (opened?.db.isTransaction) {
      throw new MaxStateLeaseError("State lease acquisition requires no active transaction", {
        code: "MAX_STATE_LEASE_INVALID_INPUT",
      });
    }
  };
  const { runMaxStateWorkerOperation } = await loadMaxStateLeaseWorkerStore();
  assertAdmission();
  const result = await runMaxStateWorkerOperation(
    context,
    (scope) =>
      scope.execute(
        {
          type: "stateLease.acquire",
          input: { ...input, schemaPolicy: database.schemaPolicy },
        },
        { signal },
      ),
    {
      signal,
      existingOnly: database.schemaPolicy === "existing",
      assertCurrent: assertAdmission,
      createAdmission: createSqliteWorkerWriteAdmission(assertAdmission, [
        context.admission.databasePath,
      ]),
    },
  );
  if (!result) {
    throw new Error("State lease acquisition requires an existing database");
  }
  if (result.kind === "acquired") {
    assertAdmission();
    captureSource?.({ context, identity: sourceIdentity, database: opened });
  }
  return result;
}

type LeaseWorkerOwner = ReturnType<typeof createMaxStateLeaseWorkerOwner>;
type LeaseWorkerOperation<T> = (
  scope: Pick<SqliteWorkerStore<MaxStateLeaseLifecycleOperations>, "execute">,
  identity: MaxStateLeaseIdentity,
) => Promise<T>;

export async function prepareMaxStateLeaseStorageRuntime(): Promise<void> {
  await Promise.all([
    loadMaxStateLeaseWorkerStore(),
    import("../infra/sqlite-worker-identity.js"),
  ]);
}

function admittedWorkerOperation<T>(
  context: MaxStateWorkerContext,
  operation: LeaseWorkerOperation<T>,
  signal?: AbortSignal,
) {
  return async (admission: WorkerLeaseScope): Promise<T> => {
    const { runMaxStateWorkerOperation } = await loadMaxStateLeaseWorkerStore();
    return runMaxStateWorkerOperation(
      context,
      (scope) => operation(scope, admission.identity),
      {
        signal,
        assertCurrent: admission.assertCurrent,
        createAdmission: admission.createAdmission,
      },
    );
  };
}

export function createMaxStateLeaseWorkerStorage(
  context: MaxStateWorkerContext,
  processBound = false,
  prepareCommand?: MaxStateLeasePreparedCommand,
) {
  const storage = {
    path: context.admission.databasePath,
    assertCurrent() {
      context.maintenanceScope?.assertAdmission();
      context.admission.assertCurrent();
    },
    async withRetainedStartup<T>(
      operation: (startupContext: MaxStateWorkerContext) => Promise<T>,
      assertCurrent: () => void,
    ): Promise<T> {
      assertCurrent();
      const { runMaxStateWorkerOperation } = await loadMaxStateLeaseWorkerStore();
      return runMaxStateWorkerOperation(context, () => operation(context), { assertCurrent });
    },
    acquire(
      owner: LeaseWorkerOwner,
      leaseMs: number,
      operationLabel: string,
      signal?: AbortSignal,
      observeExpiry = false,
    ): Promise<MaxStateLeaseAcquisition> {
      return owner.runLifecycle(
        "acquire",
        admittedWorkerOperation(
          context,
          (scope, identity) =>
            scope.execute(
              {
                type: "stateLease.acquire",
                input: {
                  identity,
                  leaseMs,
                  operationLabel,
                  processBound,
                  ...(prepareCommand ? { prepareCommand } : {}),
                  ...(observeExpiry ? { observeExpiry: true as const } : {}),
                },
              },
              { signal },
            ),
          signal,
        ),
      );
    },
    verify(owner: LeaseWorkerOwner, signal?: AbortSignal): Promise<number> {
      return owner.runLifecycle(
        "verify",
        admittedWorkerOperation(context, (scope, identity) =>
          scope.execute({ type: "stateLease.verify", input: { identity } }, { signal }),
        ),
      );
    },
    renew(
      owner: LeaseWorkerOwner,
      leaseMs: number,
      operationLabel: string,
      signal?: AbortSignal,
    ): Promise<number> {
      return owner.runLifecycle(
        "renew",
        admittedWorkerOperation(context, (scope, identity) =>
          scope.execute(
            {
              type: "stateLease.renew",
              input: { identity, leaseMs, operationLabel },
            },
            { signal },
          ),
        ),
      );
    },
    startTimer(
      owner: LeaseWorkerOwner,
      params: {
        identity: { scope: string; key: string };
        observation: BigInt64Array<SharedArrayBuffer>;
        leaseMs: number;
        heartbeatMs: number;
        operationLabel: string;
        signal: AbortSignal;
        onLost(error: unknown): void;
      },
    ): ReturnType<typeof startMaxStateLeaseTimer> & {
      verify(): Promise<number>;
      renew(): Promise<number>;
    } {
      const renew = () =>
        storage.renew(owner, params.leaseMs, params.operationLabel, params.signal);
      const timer = startMaxStateLeaseTimer({
        identity: params.identity,
        observation: params.observation,
        leaseMs: params.leaseMs,
        heartbeatMs: params.heartbeatMs,
        renew,
        onRenewError(error) {
          try {
            owner.rethrowIfUncertain(error, undefined);
          } catch (uncertainty) {
            params.onLost(uncertainty);
            return;
          }
          if (
            (error instanceof MaxStateLeaseError &&
              error.code === "MAX_STATE_LEASE_LOST") ||
            Number(Atomics.load(params.observation, leaseHeartbeatState.expiresAt)) <= Date.now()
          ) {
            params.onLost(error);
          }
        },
        onLost: (error) => params.onLost(error),
      });
      return {
        ...timer,
        verify: () => storage.verify(owner, params.signal),
        renew,
      };
    },
    release(owner: LeaseWorkerOwner, operationLabel: string): Promise<void> {
      return owner.runLifecycle("release", async (admission) => {
        const { openMaxStateWorkerCleanupStore } = await loadMaxStateLeaseWorkerStore();
        const expectedIdentity = context.admission.identity;
        admission.assertCurrent();
        const cleanupContext = {
          environment: context.environment,
          existingSchemaPath: context.existingSchemaPath,
          stateIntegrity: context.stateIntegrity,
        };
        const store = await openMaxStateWorkerCleanupStore(
          storage.path,
          cleanupContext,
          admission.assertCurrent,
          expectedIdentity,
          context.maintenanceScope,
        );
        if (!store) {
          throw new Error("State lease cleanup lost its original database");
        }
        const errors: unknown[] = [];
        try {
          await runSqliteWorkerStoreOperation(
            store,
            (scope) =>
              scope.execute({
                type: "stateLease.release",
                input: {
                  identity: admission.identity,
                  operationLabel,
                  databaseIdentity: expectedIdentity.key,
                },
              }),
            cleanupContext,
            admission.assertCurrent,
            admission.createAdmission,
          );
        } catch (error) {
          errors.push(error);
        }
        try {
          await store.close();
        } catch (error) {
          errors.push(error);
        }
        throwSqliteLifecycleErrors(errors, "State lease release and worker close failed");
      });
    },
  };
  return storage;
}
