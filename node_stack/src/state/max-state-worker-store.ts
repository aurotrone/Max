import type { DatabasePathIdentity } from "../infra/sqlite-worker-identity.js";
import type { SqliteWorkerStateContext } from "../infra/sqlite-worker-state-context.js";
import { runPluginSharedStateWork } from "../plugins/plugin-shared-state-admission.js";
import {
  getMaxStateDatabaseTerminalFailureAsync,
  recordMaxStateDatabaseOpenFailure,
  openAuroStateDatabaseCache,
} from "./max-state-db-cache.js";
import { findMaxStateDatabaseFailure } from "./max-state-db-failure.js";
import type { MaxDatabaseMaintenanceScope } from "./max-state-maintenance-context.js";
import type { MaxStateWorkerContext } from "./max-state-worker-context.types.js";
import type {
  MaxStateWorkerOperations,
  MaxStateWorkerOperationOptions as OperationOptions,
} from "./max-state-worker-contract.js";
import { hydrateMaxStateWorkerError } from "./max-state-worker-error.js";
import {
  retainMaxStateWorkerLease,
  type MaxStateWorkerLease,
} from "./max-state-worker-lease.js";
import {
  runWithCapturedWorkerContext,
  runWithMaxStateWorkerStore,
} from "./max-state-worker-operation.js";
import { getMaxStateWorkerOwner as owner } from "./max-state-worker-owner.js";
import type { DomainScope } from "./max-state-worker-store.types.js";

export type { MaxStateWorkerLease } from "./max-state-worker-lease.js";

export function openMaxStateWorkerCleanupStore(
  databasePath: string,
  context: SqliteWorkerStateContext,
  assertOwned: () => void,
  identity: DatabasePathIdentity,
  maintenanceScope?: MaxDatabaseMaintenanceScope,
  options?: { waitForAcceptedOperations?: boolean },
) {
  return owner().openCleanup(
    databasePath,
    context,
    assertOwned,
    identity,
    maintenanceScope,
    options?.waitForAcceptedOperations,
  );
}

export async function executeMaxStateWorker<Key extends keyof MaxStateWorkerOperations>(
  context: MaxStateWorkerContext,
  command: { type: Key; input: MaxStateWorkerOperations[Key]["input"] },
): Promise<MaxStateWorkerOperations[Key]["output"]> {
  const result = await runMaxStateWorkerOperation(context, (scope) => scope.execute(command));
  context.admission.assertCurrent();
  return result;
}

export function createMaxStateWorkerLease(
  context: MaxStateWorkerContext,
  finalize?: (scope: DomainScope) => Promise<void>,
  onNativeLost?: () => void,
): MaxStateWorkerLease {
  return retainMaxStateWorkerLease(
    context,
    {
      open: (captured) => owner().open(captured),
      retainOperation: (store, listener) => owner().retainOperation(store, listener),
    },
    finalize,
    onNativeLost,
  );
}

export function runMaxStateWorkerOperation<T>(
  context: MaxStateWorkerContext,
  operation: (scope: DomainScope) => Promise<T>,
  options?: OperationOptions & { existingOnly?: false },
): Promise<T>;
export function runMaxStateWorkerOperation<T>(
  context: MaxStateWorkerContext,
  operation: (scope: DomainScope) => Promise<T>,
  options: OperationOptions & { existingOnly: boolean },
): Promise<T | undefined>;
export async function runMaxStateWorkerOperation<T>(
  context: MaxStateWorkerContext,
  operation: (scope: DomainScope) => Promise<T>,
  options?: OperationOptions,
): Promise<T | undefined> {
  return runPluginSharedStateWork(() =>
    runWithCapturedWorkerContext(context, async () => {
      try {
        options?.signal?.throwIfAborted();
        context.admission.assertCurrent();
        options?.assertCurrent?.();
        const failure = await getMaxStateDatabaseTerminalFailureAsync(
          context,
          options?.signal,
        );
        if (failure) {
          throw failure;
        }
        context.admission.assertCurrent();
        options?.assertCurrent?.();
        const store = await owner().open(context, options);
        if (!store) {
          options?.signal?.throwIfAborted();
          context.admission.assertCurrent();
          if (options?.existingOnly) {
            return undefined;
          }
          throw new Error("Canonical shared-state worker did not open its database");
        }
        const releaseOperation = owner().retainOperation(store);
        try {
          options?.signal?.throwIfAborted();
          context.admission.assertCurrent();
          options?.assertCurrent?.();
          return await runWithMaxStateWorkerStore(
            store,
            context,
            operation,
            options?.assertCurrent,
            options?.createAdmission,
            options?.signal,
          );
        } finally {
          void releaseOperation();
        }
      } catch (error) {
        const hydrated = hydrateMaxStateWorkerError(error);
        const failure = findMaxStateDatabaseFailure(hydrated, context.admission.databasePath);
        if (
          failure &&
          !openAuroStateDatabaseCache.getMaxStateDatabaseRecordedFailure(
            context.admission.databasePath,
          )
        ) {
          try {
            context.admission.assertCurrent();
          } catch {
            throw hydrated;
          }
          recordMaxStateDatabaseOpenFailure(context.admission.databasePath, failure);
        }
        throw hydrated;
      }
    }),
  );
}
