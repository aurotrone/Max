import { AsyncLocalStorage } from "node:async_hooks";
import { normalizeAgentId } from "@max/normalization-core/agent-id";
import { beginPostgresReadOnlyTransaction } from "../infra/postgres-sync/transaction.js";
import { registerProcessExitCleanup } from "../infra/process-exit-cleanup.js";
import { isPostgresSqlConnection, type EngineConnection } from "../infra/sql-connection.js";
import { SQLITE_IDLE_HANDLE_TTL_MS } from "../infra/sqlite-handle-lifecycle.js";
import { runSqliteReadOperationSync } from "../infra/sqlite-schema-facts.js";
import { createSubsystemLogger } from "../logging/subsystem.js";
import { runInDetachedAsyncContext } from "../shared/detached-async-context.js";
import { resolveGlobalSingleton } from "../shared/global-singleton.js";
import type { MaxAgentDatabaseOptions } from "./max-agent-db-contract.js";
import {
  createMaxAgentDatabaseClaim,
  isMaxAgentDatabasePathCurrent,
  findMaxAgentDatabaseIdentity,
} from "./max-agent-db-identity.js";
import {
  openMaxAgentDatabaseReadOnly,
  readMaxAgentDatabase,
  readMaxAgentDatabaseSnapshot,
  withFreshMaxAgentDatabaseReadOnly,
  type MaxAgentDatabaseReadOnlyResult,
  type MaxAgentReadOnlyDatabase,
  type MaxAgentReadOnlyDatabaseHandle,
} from "./max-agent-db-readonly-open.js";
import { registerMaxAgentDatabaseSyncResource } from "./max-agent-db-resources.js";
import { assertAgentDatabaseTerminalOpenAllowed } from "./max-agent-db-terminal.js";
import {
  adoptMaxAgentDatabaseValidation,
  getMaxAgentDatabaseValidation,
  type MaxAgentDatabaseReadValidation,
} from "./max-agent-db-validation-cache.js";
import { describeAgentDatabaseValidationMismatch } from "./max-agent-db-validation-facts.js";
import { observeMaxDatabaseMaintenanceResource } from "./max-state-db-async-lifecycle.js";

export type MaxAgentDatabaseReadOnlyBehavior = {
  allowExtension?: boolean;
  snapshot?: boolean;
};

type ReadTarget = MaxAgentDatabaseOptions & { agentId: string; path: string };
type ReadScopeTarget = {
  agentId: string;
  path: string;
  validation?: MaxAgentDatabaseReadValidation;
  assertSourceCurrent?: () => void;
};
type SnapshotHold = { database?: MaxAgentReadOnlyDatabaseHandle; end?: () => void };
const readOnlyScope = resolveGlobalSingleton(
  Symbol.for("max.agentDatabaseReadOnlyScopeStorage"),
  () =>
    new AsyncLocalStorage<{
      scope: MaxAgentDatabaseReadOnlyScope;
      target: ReadScopeTarget;
    }>(),
);
const log = createSubsystemLogger("state/agent-db");
type ReadOnlyScopes = {
  paths: Map<string, MaxAgentDatabaseReadOnlyScope>;
  active: Set<MaxAgentDatabaseReadOnlyScope>;
  unregisterExit?: () => void;
};
const retainedScopes = resolveGlobalSingleton<ReadOnlyScopes>(
  Symbol.for("max.agentDatabaseReadOnlyScopes"),
  () => ({ paths: new Map(), active: new Set() }),
);

export class MaxAgentDatabaseReadOnlyScope {
  private database?: MaxAgentReadOnlyDatabaseHandle;
  private retainedValidation?: MaxAgentDatabaseReadValidation;
  private target?: ReadScopeTarget;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private unregisterResource?: () => void;
  private borrowers = 0;
  private snapshotHold?: SnapshotHold;

  constructor(private readonly cached = false) {}

  get hasRetainedConnection(): boolean {
    return this.database !== undefined;
  }

  invalidateProjection(
    databaseIdentity: string,
    invalidate: (database: EngineConnection) => void,
  ): void {
    if (
      this.database &&
      findMaxAgentDatabaseIdentity(this.database)?.identity === databaseIdentity
    ) {
      invalidate(this.database.db);
    }
  }

  closeIfIdle(): void {
    if (this.borrowers === 0 && (!this.database?.db.isOpen || !this.database.db.isTransaction)) {
      this.discardConnection();
    }
  }

  close(): void {
    clearTimeout(this.idleTimer);
    this.idleTimer = undefined;
    this.database?.close();
    this.database = undefined;
    this.retainedValidation = undefined;
    this.borrowers = 0;
    if (this.target && retainedScopes.paths.get(this.target.path) === this) {
      retainedScopes.paths.delete(this.target.path);
    }
    this.target = undefined;
    this.unregisterResource?.();
    this.unregisterResource = undefined;
    retainedScopes.active.delete(this);
    if (retainedScopes.active.size === 0) {
      retainedScopes.unregisterExit?.();
      retainedScopes.unregisterExit = undefined;
    }
  }

  private discardConnection(): void {
    const target = this.target;
    this.close();
    if (!this.cached) {
      this.target = target;
    }
  }

  private touch(): void {
    if (!this.database) {
      return;
    }
    if (this.idleTimer) {
      this.idleTimer.refresh();
      return;
    }
    this.idleTimer = runInDetachedAsyncContext(() =>
      setTimeout(() => {
        this.idleTimer = undefined;
        try {
          this.closeIfIdle();
        } catch (error) {
          log.warn("Idle agent read-only database cleanup failed", {
            path: this.database?.path,
            error,
          });
        } finally {
          this.touch();
        }
      }, SQLITE_IDLE_HANDLE_TTL_MS),
    );
    this.idleTimer.unref();
  }

  run<T>(target: ReadScopeTarget, operation: () => T): T {
    if (this.target?.agentId !== target.agentId || this.target.path !== target.path) {
      this.close();
    }
    this.target = target;
    return readOnlyScope.run({ scope: this, target }, operation);
  }

  matches(agentId: string, pathname: string): boolean {
    return this.target?.agentId === agentId && this.target.path === pathname;
  }

  private requestTarget(): ReadScopeTarget | undefined {
    const request = readOnlyScope.getStore();
    return request?.scope === this && this.matches(request.target.agentId, request.target.path)
      ? request.target
      : this.target;
  }

  async runInSnapshot<T>(operation: () => Promise<T>): Promise<T> {
    const hold: SnapshotHold = {};
    this.snapshotHold = hold;
    try {
      return await operation();
    } finally {
      this.snapshotHold = undefined;
      this.endSnapshotHold(hold);
    }
  }

  private endSnapshotHold(hold: SnapshotHold): void {
    const { database, end } = hold;
    hold.database = hold.end = undefined;
    if (database) {
      end?.();
      this.releaseBorrow(database);
    }
  }

  private acquire(options: MaxAgentDatabaseOptions) {
    const finish = (database: MaxAgentReadOnlyDatabaseHandle) => {
      const requestedAgentId = normalizeAgentId(options.agentId);
      if (database.agentId !== requestedAgentId) {
        throw new Error(
          `Max agent database ${database.path} belongs to agent ${database.agentId}; requested agent ${requestedAgentId}.`,
        );
      }
      observeMaxDatabaseMaintenanceResource(this.unregisterResource);
      this.touch();
      return { found: true, database } as const;
    };
    if (
      this.database &&
      ((this.retainedValidation &&
        Atomics.load(new Int32Array(this.retainedValidation.valid), 0) !== 1) ||
        !isMaxAgentDatabasePathCurrent(this.database))
    ) {
      this.discardConnection();
    }
    if (this.database) {
      assertAgentDatabaseTerminalOpenAllowed(this.database.path);
    }
    if (!this.database) {
      const opened = openMaxAgentDatabaseReadOnly(options);
      if (!opened.found) {
        this.discardConnection();
        return opened;
      }
      this.database = opened.database;
      this.target = { ...this.target, agentId: this.database.agentId, path: this.database.path };
      try {
        this.unregisterResource = registerMaxAgentDatabaseSyncResource({
          agentId: this.target.agentId,
          path: this.target.path,
          revoke: () => this.close(),
          close: () => this.close(),
        });
        retainedScopes.active.add(this);
        if (this.cached) {
          retainedScopes.paths.set(this.database.path, this);
        }
        retainedScopes.unregisterExit ??= registerProcessExitCleanup(() => {
          for (const scope of retainedScopes.active) {
            scope.close();
          }
        });
      } catch (error) {
        this.discardConnection();
        throw error;
      }
    }
    const database = this.database;
    const validation = this.requestTarget()?.validation;
    if (validation && !adoptMaxAgentDatabaseValidation(database, validation)) {
      throw new Error(
        `Session reader validation does not match its current physical owner: ${describeAgentDatabaseValidationMismatch(database, validation)}`,
      );
    }
    this.retainedValidation ??= getMaxAgentDatabaseValidation(database);
    return finish(database);
  }

  private releaseBorrow(database: MaxAgentReadOnlyDatabaseHandle): void {
    if (this.database !== database) {
      return;
    }
    this.borrowers--;
    if (this.borrowers === 0 && isPostgresSqlConnection(database.db)) {
      database.db.releaseIdleTransport();
    }
    if (
      this.cached &&
      this.borrowers === 0 &&
      this.database &&
      (!this.database.db.isOpen || this.database.db.isTransaction)
    ) {
      this.discardConnection();
    } else {
      this.touch();
    }
  }

  retain(options: MaxAgentDatabaseOptions) {
    this.requestTarget()?.assertSourceCurrent?.();
    const opened =
      this.database?.db.isOpen && this.database.db.isTransaction
        ? openMaxAgentDatabaseReadOnly(options)
        : this.acquire(options);
    if (!opened.found) {
      return opened;
    }
    const { database } = opened;
    const shared = database === this.database;
    if (shared) {
      this.borrowers++;
    }
    return {
      found: true,
      database,
      claim: createMaxAgentDatabaseClaim(database, () => {
        if (shared) {
          this.releaseBorrow(database);
        } else {
          database.close();
        }
      }),
    } as const;
  }

  read<T>(
    operation: (database: MaxAgentReadOnlyDatabase) => T,
    options: MaxAgentDatabaseOptions,
    behavior: MaxAgentDatabaseReadOnlyBehavior = {},
  ): MaxAgentDatabaseReadOnlyResult<T> {
    this.requestTarget()?.assertSourceCurrent?.();
    const hold = this.snapshotHold;
    if (
      this.database?.db.isOpen &&
      this.database.db.isTransaction &&
      hold?.database !== this.database
    ) {
      return withFreshMaxAgentDatabaseReadOnly(operation, options, behavior);
    }
    const opened = this.acquire(options);
    if (!opened.found) {
      return opened;
    }
    const { database } = opened;
    this.borrowers++;
    try {
      if (hold && hold.database !== database && isPostgresSqlConnection(database.db)) {
        this.endSnapshotHold(hold);
        hold.end = beginPostgresReadOnlyTransaction(database.db);
        hold.database = database;
        this.borrowers++;
      }
      return behavior.snapshot
        ? readMaxAgentDatabaseSnapshot(database, operation)
        : runSqliteReadOperationSync(database.db, () =>
            readMaxAgentDatabase(database, operation),
          );
    } catch (error) {
      if (hold?.database === database) {
        this.endSnapshotHold(hold);
      }
      if (this.cached && this.borrowers === 1) {
        this.discardConnection();
      }
      throw error;
    } finally {
      this.releaseBorrow(database);
    }
  }
}

function cachedScope(options: ReadTarget): MaxAgentDatabaseReadOnlyScope {
  let scope = retainedScopes.paths.get(options.path);
  if (!scope) {
    scope = new MaxAgentDatabaseReadOnlyScope(true);
    scope.run(options, () => {});
    retainedScopes.paths.set(options.path, scope);
  }
  return scope;
}

export function invalidateMaxAgentReadOnlyProjections(
  databaseIdentity: string,
  invalidate: (database: EngineConnection) => void,
): void {
  for (const scope of retainedScopes.active) {
    scope.invalidateProjection(databaseIdentity, invalidate);
  }
}

export function closeIdleMaxAgentDatabaseReadOnly(pathname: string): void {
  retainedScopes.paths.get(pathname)?.closeIfIdle();
}

export function getMatchingMaxAgentDatabaseReadOnlyScope(
  agentId: string,
  pathname: string,
): MaxAgentDatabaseReadOnlyScope | undefined {
  const scope = readOnlyScope.getStore()?.scope;
  return scope?.matches(agentId, pathname) ? scope : undefined;
}

export function retainCachedMaxAgentDatabaseReadOnly(options: ReadTarget) {
  return (
    getMatchingMaxAgentDatabaseReadOnlyScope(options.agentId, options.path) ??
    cachedScope(options)
  ).retain(options);
}

export function runInScopedMaxAgentReadSnapshot<T>(operation: () => Promise<T>): Promise<T> {
  return readOnlyScope.getStore()?.scope.runInSnapshot(operation) ?? operation();
}

export function withScopedMaxAgentDatabaseReadOnly<T>(
  operation: (database: MaxAgentReadOnlyDatabase) => T,
  options: ReadTarget,
  behavior: MaxAgentDatabaseReadOnlyBehavior = {},
): MaxAgentDatabaseReadOnlyResult<T> {
  if (behavior.allowExtension) {
    return withFreshMaxAgentDatabaseReadOnly(operation, options, behavior);
  }
  return (
    getMatchingMaxAgentDatabaseReadOnlyScope(options.agentId, options.path) ??
    cachedScope(options)
  ).read(operation, options, behavior);
}
