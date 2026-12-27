import type { Transferable } from "node:worker_threads";
import type { SqliteTransactionOptions } from "../infra/sqlite-transaction.js";
import type { DatabasePathIdentity } from "../infra/sqlite-worker-identity.js";
import type {
  MaxAgentDatabase,
  MaxAgentDatabaseOptions,
} from "./max-agent-db-contract.js";
import type { MaxStateDatabase } from "./max-state-db-contract.js";

export type AgentWorkerOperationContext = {
  open: () => MaxAgentDatabase;
  options: MaxAgentDatabaseOptions & { path: string };
  admit: (
    stage: "prepare" | "transaction" | "commit",
    publication?: unknown,
    transferList?: Transferable[],
  ) => void;
  writeTransaction: <T>(
    operationLabel: string,
    owner: string,
    write: (current: MaxAgentDatabase) => T,
    diagnosticContext?: SqliteTransactionOptions["diagnosticContext"],
    singleStatement?: boolean,
  ) => T;
  writeSharedTransaction?: <T>(
    source: DatabasePathIdentity,
    write: (current: MaxStateDatabase) => T,
  ) => T;
};
