import fs from "node:fs";
import path from "node:path";
import { withEngineStoreAdmission } from "../infra/database-engine/admission-scope.js";
import { hasErrnoCode } from "../infra/errno.js";
import type { EngineConnection } from "../infra/sql-connection.js";
import { isPostgresSqlConnection } from "../infra/sql-connection.js";
import { runWithSqliteBusyTimeout } from "../infra/sqlite-busy-timeout.js";
import { resolveSqliteInspectionSignal } from "../infra/sqlite-readonly-worker-context.js";
import { prepareSqliteReadOnlyLocation } from "../infra/sqlite-snapshot-source.js";
import { isLiveStateRead } from "./artifact-preserving-state-reads.js";
import { createAgentDatabaseLeaseStaleReasonReader } from "./max-agent-db-lease-provenance.js";
import { readAgentDatabaseLeases } from "./max-agent-db-lease-rows.js";
import { MaxAgentDatabaseLeaseActiveError } from "./max-agent-db-lease.js";
import { openAuroStateDatabaseCache } from "./max-state-db-cache.js";
import type {
  MaxStateDatabaseOptions,
  MaxStateSchemaReadAdmission,
} from "./max-state-db-contract.js";
import { isStatePostgres } from "./max-state-db-engine.js";
import { withMaxStateReadOnlyLocation } from "./max-state-db-read-connection.js";
import { tableExists } from "./max-state-db-schema-helpers.js";
import { resolveMaxStateSqlitePath } from "./max-state-db.paths.js";

export async function readActiveMaxAgentDatabaseLeasesReadOnly(
  options: MaxStateDatabaseOptions = {},
  admitSchema?: MaxStateSchemaReadAdmission,
  signal = resolveSqliteInspectionSignal(),
): Promise<ReturnType<typeof readAgentDatabaseLeases>> {
  signal?.throwIfAborted();
  const pathname = path.resolve(options.path ?? resolveMaxStateSqlitePath(options.env));
  try {
    await fs.promises.stat(pathname);
  } catch (error) {
    if (hasErrnoCode(error, "ENOENT")) {
      return [];
    }
    throw error;
  }
  const cached = openAuroStateDatabaseCache.isMaxStateDatabaseOpen(pathname)
    ? openAuroStateDatabaseCache.getMaxStateDatabaseIfOpenAtPath(pathname)
    : undefined;
  if (!cached) {
    const prepared =
      isStatePostgres() || isLiveStateRead()
        ? undefined
        : await prepareSqliteReadOnlyLocation(pathname, {
            signal,
            preserveSourceArtifacts: true,
            requireCleanup: true,
            reuse: true,
          });
    try {
      signal?.throwIfAborted();
      return withEngineStoreAdmission(() =>
        withMaxStateReadOnlyLocation(
          ({ db }) => readActiveMaxAgentDatabaseLeasesInDatabase(db),
          pathname,
          prepared?.location ?? pathname,
          admitSchema,
          undefined,
          prepared?.cleanupRoot,
        ),
      );
    } finally {
      await prepared?.cleanupAsync();
    }
  }
  signal?.throwIfAborted();
  return withEngineStoreAdmission(() => {
    const closeAdmission = isPostgresSqlConnection(cached.db)
      ? undefined
      : admitSchema?.(cached.db);
    try {
      return readActiveMaxAgentDatabaseLeasesInDatabase(cached.db);
    } finally {
      closeAdmission?.();
    }
  });
}

function readActiveMaxAgentDatabaseLeasesInDatabase(database: EngineConnection) {
  const read = () => {
    if (!tableExists(database, "agent_database_leases")) {
      return [];
    }
    const staleReasonFor = createAgentDatabaseLeaseStaleReasonReader();
    return readAgentDatabaseLeases(database).filter((row) => !staleReasonFor(row));
  };
  return isPostgresSqlConnection(database) ? read() : runWithSqliteBusyTimeout(database, 250, read);
}

export async function assertNoMaxAgentDatabaseLeasesReadOnly(
  options: MaxStateDatabaseOptions = {},
  admitSchema?: MaxStateSchemaReadAdmission,
  signal?: AbortSignal,
): Promise<void> {
  const owners = await readActiveMaxAgentDatabaseLeasesReadOnly(options, admitSchema, signal);
  const [owner] = owners;
  if (owner) {
    throw new MaxAgentDatabaseLeaseActiveError(
      `Agent ${owner.agent_id} database is still open in process ${owner.owner_pid}; stop the Gateway and other Max processes, or reboot, then rerun max doctor --fix.`,
      [...new Set(owners.map((row) => row.owner_pid))],
    );
  }
}
