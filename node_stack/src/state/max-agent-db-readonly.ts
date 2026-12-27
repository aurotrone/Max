import { registerNodeSqliteDisposeCallback } from "../infra/kysely-sync-cache-state.js";
import { sqlPublicationAnchor, type EngineConnection } from "../infra/sql-connection.js";
import { runSqliteReadOperationSync } from "../infra/sqlite-schema-facts.js";
import { normalizeAgentId } from "../routing/session-key.js";
import { resolveGlobalSingleton } from "../shared/global-singleton.js";
import { isArtifactPreservingStateRead } from "./artifact-preserving-state-reads.js";
import {
  getMaxAgentDatabaseIfOpen,
  retainAgentDatabase,
} from "./max-agent-db-borrower.js";
import type {
  MaxAgentDatabase,
  MaxAgentDatabaseOptions,
} from "./max-agent-db-contract.js";
import {
  createMaxAgentDatabaseClaim,
  type MaxAgentDatabaseClaim,
} from "./max-agent-db-identity.js";
import {
  openMaxAgentDatabaseReadOnly,
  readMaxAgentDatabase,
  readMaxAgentDatabaseSnapshot,
  withFreshMaxAgentDatabaseReadOnly,
  type MaxAgentDatabaseReadOnlyResult,
  type MaxAgentReadOnlyDatabase,
} from "./max-agent-db-readonly-open.js";
import {
  getMatchingMaxAgentDatabaseReadOnlyScope,
  retainCachedMaxAgentDatabaseReadOnly,
  withScopedMaxAgentDatabaseReadOnly,
  type MaxAgentDatabaseReadOnlyBehavior,
  MaxAgentDatabaseReadOnlyScope,
} from "./max-agent-db-readonly-scope.js";
import {
  isIncognitoMaxAgentSqlitePath,
  resolveMaxAgentSqlitePath,
} from "./max-agent-db.paths.js";

const companions = resolveGlobalSingleton(
  Symbol.for("max.agentDatabaseReadOnlyCompanions"),
  () => new WeakMap<EngineConnection, MaxAgentDatabaseReadOnlyScope>(),
);

export {
  openMaxAgentDatabaseReadOnly,
  type MaxAgentReadOnlyDatabase,
} from "./max-agent-db-readonly-open.js";

function findOpenAgentDatabase(
  options: MaxAgentDatabaseOptions,
): MaxAgentDatabase | undefined {
  try {
    return getMaxAgentDatabaseIfOpen(options);
  } catch {
    return undefined;
  }
}

export function retainMaxAgentDatabaseReadOnly(
  options: MaxAgentDatabaseOptions,
):
  | { found: true; database: MaxAgentReadOnlyDatabase; claim: MaxAgentDatabaseClaim }
  | { found: false; reason: "database-missing" | "schema-missing" } {
  const agentId = normalizeAgentId(options.agentId);
  const pathname = resolveMaxAgentSqlitePath({ ...options, agentId });
  if (isArtifactPreservingStateRead("agent", pathname)) {
    const inspected = openMaxAgentDatabaseReadOnly(options);
    return inspected.found
      ? {
          found: true,
          database: inspected.database,
          claim: createMaxAgentDatabaseClaim(inspected.database, inspected.database.close),
        }
      : inspected;
  }
  const scoped = getMatchingMaxAgentDatabaseReadOnlyScope(agentId, pathname);
  if (scoped) {
    return scoped.retain({ ...options, agentId, path: pathname });
  }
  const opened = findOpenAgentDatabase(options);
  if (opened && !opened.db.isTransaction) {
    return {
      found: true,
      database: opened,
      claim: createMaxAgentDatabaseClaim(opened, retainAgentDatabase(opened.db)),
    };
  }
  return retainCachedMaxAgentDatabaseReadOnly({ ...options, agentId, path: pathname });
}

export function withMaxAgentDatabaseReadOnly<T>(
  operation: (database: MaxAgentReadOnlyDatabase) => T,
  options: MaxAgentDatabaseOptions,
  behavior: MaxAgentDatabaseReadOnlyBehavior = {},
): MaxAgentDatabaseReadOnlyResult<T> {
  const agentId = normalizeAgentId(options.agentId);
  const pathname = resolveMaxAgentSqlitePath({ ...options, agentId });
  if (isArtifactPreservingStateRead("agent", pathname)) {
    return withFreshMaxAgentDatabaseReadOnly(operation, options, behavior);
  }
  if (isIncognitoMaxAgentSqlitePath(pathname, { agentId, env: options.env })) {
    return { found: false, reason: "database-missing" };
  }
  if (!behavior.allowExtension) {
    const scoped = getMatchingMaxAgentDatabaseReadOnlyScope(agentId, pathname);
    if (scoped) {
      return scoped.read(operation, { ...options, agentId, path: pathname }, behavior);
    }
  }
  const processOpened = behavior.allowExtension
    ? undefined
    : findOpenAgentDatabase({ ...options, agentId });
  if (processOpened?.db.isTransaction) {
    const companionOptions = { ...options, agentId };
    let scope = companions.get(processOpened.db);
    if (!scope) {
      scope = new MaxAgentDatabaseReadOnlyScope(true);
      const owned = scope;
      registerNodeSqliteDisposeCallback(sqlPublicationAnchor(processOpened.db), () =>
        owned.close(),
      );
      companions.set(processOpened.db, scope);
    }
    const owned = scope;
    return owned.run({ agentId: processOpened.agentId, path: processOpened.path }, () =>
      owned.read(operation, companionOptions, behavior),
    );
  }
  if (!processOpened) {
    return withScopedMaxAgentDatabaseReadOnly(
      operation,
      { ...options, agentId, path: pathname },
      behavior,
    );
  }
  if (behavior.snapshot) {
    return readMaxAgentDatabaseSnapshot(processOpened, operation);
  }
  return runSqliteReadOperationSync(processOpened.db, () =>
    readMaxAgentDatabase(processOpened, operation),
  );
}
