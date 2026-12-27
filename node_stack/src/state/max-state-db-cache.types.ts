import type { EngineConnection } from "../infra/sql-connection.js";
import type { createSqliteTerminalOpenLatch } from "../infra/sqlite-terminal-open-latch.js";
import type { DatabasePathIdentity } from "../infra/sqlite-worker-identity.js";
import type { createMaxStateDatabaseAsyncLifecycle } from "./max-state-db-async-lifecycle.js";
import type { StateDatabaseBorrowers } from "./max-state-db-borrow.js";
import type {
  MaxStateDatabase,
  MaxStateDatabaseLifecycleEvent,
  StateDatabaseHandle,
} from "./max-state-db-contract.js";

export type StateDatabaseLifecycle = {
  cachedDatabases: Map<string, MaxStateDatabase>;
  retainedDatabaseHandles: Map<EngineConnection, StateDatabaseHandle>;
  idleTimers: WeakMap<EngineConnection, ReturnType<typeof setTimeout>>;
  idleReferences: WeakMap<EngineConnection, Set<object>>;
  unregisterRetainedExitClose?: () => void;
  databaseIdentities: WeakMap<EngineConnection, DatabasePathIdentity>;
  borrowers: WeakMap<EngineConnection, StateDatabaseBorrowers>;
  databaseLifecycleListeners: Set<(event: MaxStateDatabaseLifecycleEvent) => void>;
  terminalOpenLatch: ReturnType<typeof createSqliteTerminalOpenLatch>;
  asyncResources: ReturnType<typeof createMaxStateDatabaseAsyncLifecycle>;
};
