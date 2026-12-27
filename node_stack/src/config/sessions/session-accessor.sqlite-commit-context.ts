import { createDeferredCore } from "../../shared/deferred.js";
import { assertAgentDatabaseAdmitted } from "../../state/agent-database-admission.js";
import { retainAgentDatabase } from "../../state/max-agent-db-borrower.js";
import { isMaxAgentDatabasePathCurrent } from "../../state/max-agent-db-identity.js";
import { agentDatabaseLifecycle } from "../../state/max-agent-db-lifecycle.js";
import { registerMaxAgentDatabaseAsyncResource } from "../../state/max-agent-db-resources.js";
import type { MaxAgentDatabase } from "../../state/max-agent-db.js";
import { getMaxDatabaseMaintenanceScope } from "../../state/max-state-db-async-lifecycle.js";
import {
  captureMaxStateDatabaseReadAdmission,
  registerMaxStateDatabaseAsyncResource,
} from "../../state/max-state-db-cache.js";
import { resolveMaxStateSqlitePath } from "../../state/max-state-db.paths.js";
import type { SessionEntryCommitContext } from "./session-accessor.types.js";

export async function withNativeSessionCommitContext<T>(
  database: MaxAgentDatabase,
  env: NodeJS.ProcessEnv,
  commit: (source?: SessionEntryCommitContext) => T,
  afterCommitted?: (context: SessionEntryCommitContext) => Promise<void>,
): Promise<T> {
  if (!afterCommitted) {
    return commit();
  }
  if (database.db.isTransaction) {
    throw new Error("Session commit follow-up requires an outer transaction");
  }
  const capturedEnv = Object.freeze({ ...env });
  const state = captureMaxStateDatabaseReadAdmission(
    resolveMaxStateSqlitePath(capturedEnv),
  );
  const maintenance = getMaxDatabaseMaintenanceScope();
  const completion = createDeferredCore();
  let active = true;
  const revoke = () => {
    active = false;
  };
  const context: SessionEntryCommitContext = {
    env: capturedEnv,
    assertCurrent() {
      if (
        !active ||
        agentDatabaseLifecycle.databases.get(database.path) !== database ||
        !isMaxAgentDatabasePathCurrent(database)
      ) {
        throw new Error("Session commit owner is no longer current");
      }
      if (agentDatabaseLifecycle.failures.has(database.path)) {
        throw agentDatabaseLifecycle.failures.get(database.path);
      }
      state.assertCurrent();
      maintenance?.assertAdmission();
      assertAgentDatabaseAdmitted(database.agentId, { env: capturedEnv });
    },
  };
  context.assertCurrent();
  const release = retainAgentDatabase(database.db);
  let unregisterAgent: (() => void) | undefined;
  let unregisterState: (() => void) | undefined;
  try {
    unregisterAgent = registerMaxAgentDatabaseAsyncResource({
      agentId: database.agentId,
      path: database.path,
      revoke,
      close: () => completion.promise,
    });
    unregisterState = registerMaxStateDatabaseAsyncResource({
      admission: state,
      close: async () => {
        revoke();
        await completion.promise;
      },
    });
    const result = commit(context);
    await afterCommitted(context);
    return result;
  } finally {
    revoke();
    release();
    completion.resolve();
    unregisterAgent?.();
    unregisterState?.();
  }
}
