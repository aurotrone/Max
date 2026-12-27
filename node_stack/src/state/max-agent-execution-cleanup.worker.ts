import type { SqliteWorkerCommand } from "../infra/sqlite-worker-contract.js";
import { requestSqliteWorkerOperationAdmission } from "../infra/sqlite-worker-operation-admission.js";
import { releaseExitedMaxAgentDatabaseLeaseInDatabase } from "./max-agent-db-lease-rows.js";
import { requireMaxStateDatabaseIdentity } from "./max-state-db-cache.js";
import type { MaxStateDatabase } from "./max-state-db-contract.js";
import { runMaxStateWriteTransaction } from "./max-state-db.js";
import type { MaxStateWorkerCleanupOperations } from "./max-state-worker-contract.js";

export function executeAgentDatabaseCleanupCommand(
  command: SqliteWorkerCommand<
    Pick<MaxStateWorkerCleanupOperations, "agentDatabases.releaseExitedLease">
  >,
  database: MaxStateDatabase,
  env: NodeJS.ProcessEnv,
): void {
  runMaxStateWriteTransaction(
    (current) => {
      if (
        current.path !== command.input.sharedStatePath ||
        requireMaxStateDatabaseIdentity(current).key !== command.input.sharedStateIdentity
      ) {
        throw new Error("Retired agent cleanup cannot adopt a replacement shared database");
      }
      releaseExitedMaxAgentDatabaseLeaseInDatabase(
        current.db,
        command.input,
        command.input.outcome,
        () =>
          requestSqliteWorkerOperationAdmission({
            stage: "prepare",
            facts: "agent-integrity-invalidated",
          }),
      );
    },
    { database, path: database.path, env },
  );
}
