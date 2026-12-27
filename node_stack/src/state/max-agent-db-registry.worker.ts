import { assertDatabasePathIdentity } from "../infra/sqlite-worker-identity.js";
import {
  deferSqliteWorkerCommitReceipt,
  requestSqliteWorkerOperationAdmission,
} from "../infra/sqlite-worker-operation-admission.js";
import type { AgentDatabaseRegistryWorkerOperations } from "./max-agent-db-contract.js";
import { unregisterMaxAgentDatabase } from "./max-agent-db-registry.js";
import { requireMaxStateDatabaseIdentity } from "./max-state-db-cache.js";
import { runMaxStateWriteTransaction } from "./max-state-db.js";
import type { WorkerOperationHandlers } from "./worker-operation-registry.js";

export const agentDatabaseRegistryOperations = {
  "agentDatabaseRegistry.remove": (
    input: AgentDatabaseRegistryWorkerOperations["agentDatabaseRegistry.remove"]["input"],
    { stateOptions },
  ) => {
    const options = stateOptions();
    return runMaxStateWriteTransaction((database) => {
      requestSqliteWorkerOperationAdmission({ stage: "transaction", facts: undefined });
      assertDatabasePathIdentity(input.agentPath, input.identity);
      unregisterMaxAgentDatabase({
        agentId: input.agentId,
        path: input.agentPath,
        env: options.env,
      });
      requestSqliteWorkerOperationAdmission({ stage: "commit", facts: undefined });
      const receipt = {
        agentId: input.agentId,
        agentPath: input.agentPath,
        stateDatabasePath: database.path,
        stateDatabaseIdentity: requireMaxStateDatabaseIdentity(database).key,
      };
      deferSqliteWorkerCommitReceipt(database.db, receipt);
      return receipt;
    }, options);
  },
} satisfies WorkerOperationHandlers;
