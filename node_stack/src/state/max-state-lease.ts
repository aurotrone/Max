import { randomUUID } from "node:crypto";
import { materializeErrorStack } from "../infra/error-graph-internal.js";
import { isPostgresSqlConnection, type EngineConnection } from "../infra/sql-connection.js";
import { createSqliteLifecycleAggregateError } from "../infra/sqlite-lifecycle-errors.js";
import { stageSqliteTransactionState } from "../infra/sqlite-post-commit.js";
import { scheduleAbsoluteDeadline } from "../utils/absolute-deadline.js";
import {
  getMaxDatabaseMaintenanceScope,
  type MaxDatabaseMaintenanceScope,
} from "./max-state-db-async-lifecycle.js";
import { isManagedStateTransaction } from "./max-state-db-transaction.js";
import { acquireMaxStateLease } from "./max-state-lease-acquisition.js";
import { createMaxStateLeaseCleanup } from "./max-state-lease-cleanup.js";
import type {
  MaxStateLeaseContext,
  MaxStateAsyncLeaseContext,
} from "./max-state-lease-context.js";
import {
  createMaxStateLeaseError as leaseError,
  createMaxStateLeaseAbortError as abortError,
  createMaxStateLeaseLostError,
  isRetryableLeaseRenewalError,
  resolveMaxStateLeaseOperationError,
  MaxStateLeaseError,
} from "./max-state-lease-error.js";
import {
  createLeaseHeartbeatState,
  readLeaseHeartbeatExpiry,
  leaseHeartbeatState,
} from "./max-state-lease-heartbeat-shared.js";
import {
  startMaxStateLeaseHeartbeat,
  type startMaxStateLeaseTimer,
  type LeaseHeartbeatCleanup,
} from "./max-state-lease-heartbeat.js";
import { startMaxStateLeaseNativeHeartbeat } from "./max-state-lease-native-heartbeat.js";
import {
  validateMaxStateLeaseOptions,
  type MaxStateLeaseOptions,
  type MaxStateLeaseInvocation as LeaseInvocation,
} from "./max-state-lease-options.js";
import { registerProcessExitLeaseCleanup } from "./max-state-lease-process-exit.js";
import {
  createMaxStateLeaseLostErrorFromDatabase,
  prepareLeaseDatabase,
  prepareMaxStateLeaseVerification,
  resolveLeaseDatabasePath,
  renewMaxStateLease as renew,
  renewMaxStateLeaseForHandoff as renewForHandoff,
  verifyMaxStateLeaseOwnership as verifyLeaseOwnership,
  releaseMaxStateLease as release,
  releaseMaxStateLeaseBestEffort as releaseBestEffort,
  type MaxStateLeaseOwnerIdentity as LeaseIdentity,
  type MaxStateLeaseNativeSource,
} from "./max-state-lease-storage.js";
import { renewMaxStateLeaseUnderWriteFence } from "./max-state-lease-store.js";
import { createMaxStateLeaseWorkerOwner } from "./max-state-lease-worker-owner.js";
import {
  acquireLease,
  createMaxStateLeaseWorkerStorage,
} from "./max-state-lease-worker-storage.js";
import type { MaxStateLeaseIdentity } from "./max-state-lease.types.js";
import type { MaxStateWorkerContext } from "./max-state-worker-context.types.js";

export type {
  MaxStateLeaseContext,
  MaxStateAsyncLeaseContext,
} from "./max-state-lease-context.js";
export { MaxStateLeaseError } from "./max-state-lease-error.js";

export async function withMaxStateLease<T>(
  options: MaxStateLeaseOptions,
  run: (lease: MaxStateLeaseContext, identity: MaxStateLeaseIdentity) => Promise<T>,
): Promise<T> {
  return runStateLeaseOwner({ kind: "native", options, run });
}

export async function withMaxStateLeaseAsync<T>(
  options: Omit<MaxStateLeaseOptions, "database" | "prepareDatabase">,
  context: MaxStateWorkerContext,
  run: (lease: MaxStateAsyncLeaseContext, identity: MaxStateLeaseIdentity) => Promise<T>,
): Promise<T> {
  return runStateLeaseOwner({
    kind: "worker",
    options: {
      ...options,
      database: {
        scope: "shared",
        options: { path: context.admission.databasePath, env: context.environment },
      },
    },
    context,
    run,
  });
}

function runStateLeaseOwner<T>(invocation: LeaseInvocation<T>): Promise<T> {
  const maintenance =
    invocation.kind === "worker"
      ? invocation.context.maintenanceScope
      : getMaxDatabaseMaintenanceScope();
  const run = () => runStateLeaseOwnerInScope(invocation, maintenance);
  return maintenance ? maintenance.run(() => maintenance.track(run())) : run();
}

async function runStateLeaseOwnerInScope<T>(
  invocation: LeaseInvocation<T>,
  maintenance: MaxDatabaseMaintenanceScope | undefined,
): Promise<T> {
  const validated = validateMaxStateLeaseOptions(invocation.options);
  const renewalTimer: { dueAt?: number; lateByMs: number } = { lateByMs: 0 };
  const identity: LeaseIdentity = {
    scope: validated.scope,
    key: validated.key,
    owner: `${validated.operationLabel}:${randomUUID()}`,
    renewalTimer,
    leaseLabel: validated.leaseLabel,
  };
  let closed = false;
  let disposed = false;
  let phase: "acquiring" | "owned" | "draining" = "acquiring";
  let heartbeatStopped = true;
  const heartbeatCleanups = new Set<LeaseHeartbeatCleanup>();
  let workerHeartbeat: ReturnType<typeof startMaxStateLeaseHeartbeat> | undefined;
  let startingHeartbeat: ReturnType<typeof startMaxStateLeaseHeartbeat> | undefined;
  let timerHeartbeat: ReturnType<typeof startMaxStateLeaseTimer> | undefined;
  let asyncOwnership: { verify(): Promise<number>; renew(): Promise<number> } | undefined;
  let expiryObservation = invocation.kind === "worker" ? createLeaseHeartbeatState() : undefined;
  const workerStorage =
    invocation.kind === "worker"
      ? createMaxStateLeaseWorkerStorage(
          invocation.context,
          validated.processBound,
          validated.prepareCommand,
        )
      : undefined;
  let workerOperations: ReturnType<typeof createMaxStateLeaseWorkerOwner> | undefined;
  let assertAcquisitionCurrent: (() => void) | undefined;
  let confirmedExpiresAt: number | undefined;
  let nativeLeaseSource: MaxStateLeaseNativeSource | undefined;
  let leaseVerification: Awaited<ReturnType<typeof prepareMaxStateLeaseVerification>>;
  const leaseLost = new AbortController();
  const operationSignal = validated.signal
    ? AbortSignal.any([validated.signal, leaseLost.signal])
    : leaseLost.signal;
  const heartbeatMs = Math.floor(validated.leaseMs / 3);
  let cancelExpiry: (() => void) | undefined;
  let nativeTimer: ReturnType<typeof startMaxStateLeaseNativeHeartbeat> | undefined;
  const abortLost = (cause?: unknown) => {
    if (!leaseLost.signal.aborted) {
      leaseLost.abort(
        cause instanceof MaxStateLeaseError
          ? cause
          : invocation.kind === "native" && phase === "owned" && !closed
            ? createMaxStateLeaseLostErrorFromDatabase(identity, validated.database, cause)
            : createMaxStateLeaseLostError(validated, cause),
      );
      materializeErrorStack(leaseLost.signal.reason);
    }
  };
  const assertActive = () => {
    leaseLost.signal.throwIfAborted();
    if (validated.signal?.aborted) {
      throw abortError(validated.signal, "operation", validated.leaseLabel);
    }
    if (
      closed ||
      timerHeartbeat?.isExpired() ||
      (phase === "owned" &&
        invocation.kind === "worker" &&
        expiryObservation !== undefined &&
        Number(Atomics.load(expiryObservation, leaseHeartbeatState.expiresAt)) <= Date.now())
    ) {
      abortLost();
      throw leaseLost.signal.reason;
    }
  };
  const assertOwnerCurrent = () => {
    assertActive();
    if (closed || confirmedExpiresAt === undefined || Date.now() >= confirmedExpiresAt) {
      abortLost();
      throw leaseLost.signal.reason;
    }
  };
  const assertWorkerCurrent = validated.heartbeat === "worker" ? assertActive : assertOwnerCurrent;
  function stopWorker() {
    void workerHeartbeat?.stop().catch(abortLost);
    void startingHeartbeat?.stop().catch(abortLost);
  }
  const stopTimer = () => {
    nativeTimer?.stop();
    void timerHeartbeat?.stopRenewal();
  };
  let unregisterProcessExitCleanup: (() => void) | undefined;
  if (workerStorage) {
    workerOperations = createMaxStateLeaseWorkerOwner({
      identity: { scope: identity.scope, key: identity.key, owner: identity.owner },
      databasePath: workerStorage.path,
      sourceContext: invocation.kind === "worker" ? invocation.context : undefined,
      expiryObservation: expiryObservation?.buffer,
      assertCurrent(purpose) {
        if (disposed) {
          throw leaseError("MAX_STATE_LEASE_LOST", "State lease owner is closed");
        }
        if (purpose === "release") {
          if (phase !== "draining" || !heartbeatStopped) {
            throw new Error("State lease cleanup has not joined its heartbeat");
          }
          return;
        }
        workerStorage.assertCurrent();
        if (purpose === "acquire") {
          if (leaseLost.signal.aborted) {
            throw leaseLost.signal.reason;
          }
          if (phase !== "acquiring") {
            throw new Error("State lease acquisition has already settled");
          }
          assertAcquisitionCurrent?.();
          return;
        }
        assertActive();
        if (phase !== "owned") {
          throw new Error("State lease no longer admits operations");
        }
        workerHeartbeat?.assertRunning();
      },
    });
  }
  const releaseOwned = async () => {
    phase = "draining";
    const params = {
      ...identity,
      database: validated.database,
      operationLabel: validated.operationLabel,
    };
    const execution = workerOperations;
    const cleanupStorage =
      workerStorage ??
      (nativeLeaseSource && validated.database.schemaPolicy !== "existing"
        ? createMaxStateLeaseWorkerStorage(nativeLeaseSource.context)
        : undefined);
    await releaseBestEffort(
      params,
      cleanupStorage && execution
        ? () => cleanupStorage.release(execution, validated.operationLabel)
        : undefined,
    );
    await execution?.settle();
  };
  workerStorage?.assertCurrent();
  const cleanup = createMaxStateLeaseCleanup({
    maintenanceScope: maintenance,
    context: invocation.kind === "worker" ? invocation.context : undefined,
    nativeIdentity: () => nativeLeaseSource?.identity,
    workerOwner: () => workerOperations,
    retryDeadline: () => readLeaseHeartbeatExpiry(expiryObservation, confirmedExpiresAt),
    revoke() {
      closed = true;
      abortLost(new Error("State lease resource owner is closing"));
      stopWorker();
    },
    async finish() {
      phase = "draining";
      closed = true;
      nativeTimer?.stop();
      await timerHeartbeat?.close();
      await workerOperations?.settle();
      const failures: unknown[] = [];
      for (const heartbeatCleanup of heartbeatCleanups) {
        try {
          await heartbeatCleanup.close();
          heartbeatCleanups.delete(heartbeatCleanup);
        } catch (error) {
          failures.push(error);
        }
      }
      if (failures.length) {
        throw createSqliteLifecycleAggregateError(
          failures,
          "State lease heartbeat cleanup failed",
          failures[0],
        );
      }
      workerHeartbeat = undefined;
      heartbeatStopped = true;
      if (
        confirmedExpiresAt !== undefined &&
        (!workerOperations || workerOperations.canRelease())
      ) {
        await releaseOwned();
      }
      await workerOperations?.settle();
      disposed = true;
      workerOperations?.close();
      leaseVerification?.release();
      leaseVerification = undefined;
    },
  });
  const run = async (): Promise<T> => {
    try {
      await acquireMaxStateLease({
        label: `${validated.leaseLabel} ${validated.scope}/${validated.key}`,
        waitMs: validated.waitMs,
        signal: validated.signal,
        assertCurrent: () => leaseLost.signal.throwIfAborted(),
        prepare:
          invocation.kind === "native" &&
          validated.prepareDatabase &&
          validated.waitMs > 0 &&
          validated.database.schemaPolicy !== "existing"
            ? () => prepareLeaseDatabase(validated.database)
            : undefined,
        acquire(assertCurrent, signal) {
          assertAcquisitionCurrent = assertCurrent;
          return workerStorage && workerOperations
            ? workerStorage.acquire(
                workerOperations,
                validated.leaseMs,
                validated.operationLabel,
                signal,
                expiryObservation !== undefined,
              )
            : acquireLease(
                validated.database,
                {
                  identity,
                  operationLabel: validated.operationLabel,
                  leaseMs: validated.leaseMs,
                  processBound: validated.processBound,
                  ...(validated.prepareCommand ? { prepareCommand: validated.prepareCommand } : {}),
                },
                assertCurrent,
                signal,
                (source) => {
                  nativeLeaseSource = source;
                },
              );
        },
        acquired(expiresAt) {
          confirmedExpiresAt = expiresAt;
          if (validated.signal?.aborted) {
            throw abortError(validated.signal, "operation", validated.leaseLabel);
          }
        },
      });
    } catch (error) {
      workerOperations?.rethrowIfUncertain(error, undefined);
      throw error;
    }
    if (confirmedExpiresAt === undefined) {
      throw new Error("State lease acquisition did not record its owner");
    }
    const acquiredAt = confirmedExpiresAt - validated.leaseMs;
    phase = "owned";
    if (nativeLeaseSource?.database) {
      leaseVerification = await prepareMaxStateLeaseVerification(nativeLeaseSource, identity);
    }
    workerOperations ??= createMaxStateLeaseWorkerOwner({
      identity: { scope: identity.scope, key: identity.key, owner: identity.owner },
      databasePath: resolveLeaseDatabasePath(validated.database),
      sourceContext: nativeLeaseSource?.context,
      sourceIdentity: nativeLeaseSource?.identity,
      assertCurrent: (purpose) => {
        if (purpose === "release") {
          if (disposed || phase !== "draining" || !heartbeatStopped) {
            throw new Error("State lease cleanup has not joined its heartbeat");
          }
          return;
        }
        assertWorkerCurrent();
        if (validated.database.schemaPolicy === "existing") {
          throw new Error("This lease mode does not support worker writes");
        }
        if (validated.heartbeat === "worker") {
          if (!workerHeartbeat) {
            abortLost();
            throw leaseLost.signal.reason;
          }
          workerHeartbeat.assertRunning();
        }
      },
    });
    unregisterProcessExitCleanup = registerProcessExitLeaseCleanup(() => {
      closed = true;
      workerOperations?.close();
      workerHeartbeat?.close();
      startingHeartbeat?.close();
      if (workerStorage || (workerOperations && !workerOperations.canRelease())) {
        return;
      }
      release({
        ...identity,
        database: validated.database,
        operationLabel: validated.operationLabel,
      });
    });
    const scheduleExpiry = () => {
      cancelExpiry?.();
      cancelExpiry = scheduleAbsoluteDeadline(
        confirmedExpiresAt ?? Date.now(),
        () => abortLost(),
        undefined,
        { unref: true },
      );
    };
    const renewAndSchedule = () => {
      confirmedExpiresAt = renew({
        ...identity,
        database: validated.database,
        operationLabel: validated.operationLabel,
        leaseMs: validated.leaseMs,
      });
      nativeTimer?.renewed();
      scheduleExpiry();
    };
    const renewOperation = () => {
      assertActive();
      if (workerHeartbeat) {
        assertOperationOwned();
      } else {
        renewAndSchedule();
      }
    };
    const assertOperationOwned = (transaction?: EngineConnection) => {
      assertActive();
      if (workerHeartbeat) {
        try {
          workerHeartbeat.assertRunning();
        } catch (error) {
          abortLost(error);
          throw leaseLost.signal.reason;
        }
      }
      if (!transaction && leaseVerification) {
        leaseVerification.verify();
        return;
      }
      verifyLeaseOwnership({ ...identity, database: validated.database, transaction });
    };
    const startWorker = async (expiresAt: number) => {
      const start = async (startupContext?: MaxStateWorkerContext) => {
        let started: ReturnType<typeof startMaxStateLeaseHeartbeat> | undefined;
        let startupCleanup: LeaseHeartbeatCleanup | undefined;
        try {
          started = startMaxStateLeaseHeartbeat({
            path: workerStorage?.path ?? resolveLeaseDatabasePath(validated.database),
            startupContext,
            identity,
            leaseMs: validated.leaseMs,
            acquiredAt,
            heartbeatMs,
            expiresAt,
            onLost: abortLost,
            expiryObservation,
            renewDuringStartup: () => {
              assertActive();
              if (!workerStorage || !workerOperations) {
                return renewForHandoff({
                  ...identity,
                  database: validated.database,
                  operationLabel: validated.operationLabel,
                  leaseMs: validated.leaseMs,
                });
              }
              const execution = workerOperations;
              return workerStorage
                .renew(execution, validated.leaseMs, validated.operationLabel, operationSignal)
                .catch(async (error: unknown) => {
                  execution.rethrowIfUncertain(error, undefined);
                  if (!isRetryableLeaseRenewalError(error)) {
                    throw error;
                  }
                  await workerStorage.verify(execution, operationSignal);
                  return "retry" as const;
                });
            },
            retainCleanup(heartbeatCleanup) {
              startupCleanup = heartbeatCleanup;
              heartbeatCleanups.add(heartbeatCleanup);
              heartbeatStopped = false;
            },
          });
          expiryObservation ??= started.expiryObservation;
          startingHeartbeat = started;
          if (validated.signal?.aborted || leaseLost.signal.aborted) {
            stopWorker();
          }
          await started.ready;
          assertActive();
          startupContext?.admission.assertCurrent();
          workerHeartbeat = started;
        } catch (error) {
          try {
            await startupCleanup?.close();
            heartbeatStopped = [...heartbeatCleanups].every((entry) => !entry.pending);
          } catch (stopError) {
            throw createSqliteLifecycleAggregateError(
              [error, stopError],
              "state lease heartbeat startup and stop failed",
              error,
            );
          }
          throw error;
        } finally {
          if (heartbeatStopped || workerHeartbeat === started) {
            startingHeartbeat = undefined;
          }
        }
      };
      if (workerStorage) {
        await workerStorage.withRetainedStartup(start, assertActive);
      } else {
        await start();
      }
    };
    const drain = async () => {
      await timerHeartbeat?.stopRenewal();
      await workerOperations?.drain();
    };

    const usesOwnerCurrent =
      validated.processBound &&
      validated.heartbeat !== "worker" &&
      validated.database.schemaPolicy !== "existing";
    const assertNativeCurrent = usesOwnerCurrent ? assertWorkerCurrent : assertOperationOwned;
    let result: T;
    try {
      const execution = workerOperations;
      if (validated.heartbeat === "worker") {
        validated.signal?.addEventListener("abort", stopWorker, { once: true });
        await startWorker(confirmedExpiresAt);
        asyncOwnership = workerStorage ? workerHeartbeat : undefined;
      } else if (workerStorage) {
        if (!execution || !expiryObservation) {
          throw new Error("Async state lease timer owner is unavailable");
        }
        const timer = workerStorage.startTimer(execution, {
          identity,
          observation: expiryObservation,
          heartbeatMs,
          leaseMs: validated.leaseMs,
          operationLabel: validated.operationLabel,
          signal: operationSignal,
          onLost: abortLost,
        });
        timerHeartbeat = timer;
        asyncOwnership = timer;
        heartbeatStopped = false;
        operationSignal.addEventListener("abort", stopTimer, { once: true });
        if (operationSignal.aborted) {
          stopTimer();
        }
      } else {
        operationSignal.addEventListener("abort", stopTimer, { once: true });
        scheduleExpiry();
        nativeTimer = startMaxStateLeaseNativeHeartbeat({
          heartbeatMs,
          renewalTimer,
          signal: operationSignal,
          expiresAt: () => confirmedExpiresAt ?? Date.now(),
          renew: renewOperation,
          lose: abortLost,
        });
      }
      if (invocation.kind === "worker") {
        const verification = asyncOwnership;
        if (!execution || !verification) {
          throw new Error("Async state lease heartbeat did not start");
        }
        const verify = async (renewLease = false) => {
          assertActive();
          const expiresAt = await (renewLease ? verification.renew() : verification.verify());
          assertActive();
          workerHeartbeat?.assertRunning();
          confirmedExpiresAt = expiresAt;
        };
        await verify();
        const lease: MaxStateAsyncLeaseContext = {
          signal: operationSignal,
          assertCurrent: execution.assertCurrent,
          assertOwned: async () => execution.run(() => verify()),
          renew: async () => execution.run(() => verify(true)),
        };
        execution.bind(lease);
        result = await invocation.run(lease, identity);
      } else {
        assertNativeCurrent();
        const lease: MaxStateLeaseContext = {
          signal: operationSignal,
          assertCurrent: usesOwnerCurrent
            ? assertOwnerCurrent
            : () => operationSignal.throwIfAborted(),
          renew: renewOperation,
          assertOwned: assertOperationOwned,
          ...(workerHeartbeat
            ? {
                assertOwnedAsync: async () => {
                  assertActive();
                  const nativeHeartbeat = workerHeartbeat;
                  if (!nativeHeartbeat) {
                    abortLost();
                    throw leaseLost.signal.reason;
                  }
                  const expiresAt = await nativeHeartbeat.verify();
                  assertActive();
                  nativeHeartbeat.assertRunning();
                  if (expiresAt <= Date.now()) {
                    abortLost();
                    assertActive();
                  }
                },
              }
            : {}),
          assertOwnedInTransaction: assertOperationOwned,
          holdWriteFence(database) {
            if (!workerHeartbeat || isPostgresSqlConnection(database)) {
              return undefined;
            }
            if (!isManagedStateTransaction(database)) {
              throw new Error("Lease write fence requires a managed state transaction");
            }
            const startedAt = Date.now();
            const fence = workerHeartbeat.holdOwnerFence();
            let expiresAt: number | undefined;
            stageSqliteTransactionState(database, {
              stage() {},
              commit: () => fence.release(expiresAt),
              rollback: () => fence.release(),
            });
            assertOperationOwned(database);
            return {
              renew() {
                expiresAt = renewMaxStateLeaseUnderWriteFence(
                  database,
                  identity,
                  acquiredAt,
                  validated.leaseMs,
                );
                if (expiresAt === undefined) {
                  throw createMaxStateLeaseLostError(validated);
                }
                fence.renewed(expiresAt);
                const durationMs = Date.now() - startedAt;
                return durationMs >= validated.leaseMs
                  ? `${validated.leaseLabel}: state write fence held for ${durationMs} ms; renewed after the native commit.`
                  : undefined;
              },
            };
          },
        };
        execution.bind(lease);
        result = await invocation.run(lease, identity);
      }
      await drain();
    } catch (error) {
      let failure = error;
      try {
        await drain();
      } catch (drainError) {
        if (drainError !== error) {
          failure = createSqliteLifecycleAggregateError(
            [error, drainError],
            "state lease operation and drainage failed",
            error,
          );
        }
      }
      const authorityError: unknown = leaseLost.signal.aborted
        ? leaseLost.signal.reason
        : validated.signal?.aborted
          ? abortError(validated.signal, "operation", validated.leaseLabel)
          : undefined;
      workerOperations?.rethrowIfUncertain(failure, authorityError);
      throw resolveMaxStateLeaseOperationError(error, failure, authorityError);
    }
    if (workerStorage) {
      assertActive();
      await asyncOwnership?.verify();
      assertActive();
    } else {
      assertNativeCurrent();
    }
    return result;
  };
  return cleanup.run(run, () => {
    phase = "draining";
    closed = true;
    unregisterProcessExitCleanup?.();
    validated.signal?.removeEventListener("abort", stopWorker);
    operationSignal.removeEventListener("abort", stopTimer);
    nativeTimer?.close();
    nativeTimer = undefined;
    cancelExpiry?.();
    cancelExpiry = undefined;
  });
}
