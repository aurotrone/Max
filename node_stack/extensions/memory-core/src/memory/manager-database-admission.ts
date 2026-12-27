import {
  resolveStateDir,
  resolveUserPath,
} from "max/plugin-sdk/memory-core-host-engine-foundation";
import type {
  readMaxAgentDatabaseIdentity,
  openMaxAgentSqliteWorkerStoreV2,
} from "max/plugin-sdk/sqlite-runtime";
import type { MemoryDatabaseFacts } from "./manager-retrieval-read.js";

export type MemoryDatabaseAdmission = {
  engine?: "postgres";
  hasIndex: boolean;
  ftsAvailable: boolean;
  identity?: ReturnType<typeof readMaxAgentDatabaseIdentity>;
  facts?: MemoryDatabaseFacts;
};

export type MemoryDatabaseOpenOptions = {
  agentId: string;
  writeOptions: Parameters<typeof openMaxAgentSqliteWorkerStoreV2>[0] & { path: string };
  readOnly: boolean;
  allowExtension: boolean;
  maintenanceSource?: import("./manager-database-context.js").MemoryIndexDatabase;
  schema: import("./manager-publication-task.js").MemoryPublicationOperations["schema.admit"]["input"];
};

export function captureMemoryDatabaseWriteOptions(
  agentId: string,
  databasePath: string,
  source?: MemoryDatabaseOpenOptions["maintenanceSource"],
) {
  const env = { ...(source?.writeOptions?.env ?? process.env) };
  env.MAX_STATE_DIR = resolveStateDir(env);
  return {
    agentId,
    path: source?.writeOptions?.path ?? resolveUserPath(databasePath),
    env,
  };
}
