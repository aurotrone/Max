export type { Generated, Selectable } from "kysely";
export { runQueuedStoreWrite, type StoreWriterQueue } from "../shared/store-writer-queue.js";
export { hasSqliteWorkerOutcomeUnknown } from "../infra/sqlite-worker-contract.js";
export { isSqliteSnapshotCapacityError } from "../infra/sqlite-snapshot-capacity-error.js";
export {
  openSqliteWorkerStore,
  runSqliteWorkerStoreOperation,
  runSqliteWorkerStoreWrite,
  SqliteWorkerError,
  type SqliteWorkerBackend,
  type SqliteWorkerCommand,
  type SqliteWorkerOperations,
  type SqliteWorkerStore,
} from "../infra/sqlite-worker-store.js";
export { requestSqliteWorkerOperationAdmission } from "../infra/sqlite-worker-operation-admission.js";
export {
  readSqliteDatabaseScopedWriteTokenForPath,
  readSqliteDatabaseWriteTokenForPath,
  retireSqliteDatabaseAdmissionForPath,
} from "../infra/sqlite-database-admission.js";
export {
  openMaxAgentSqliteWorkerStore,
  openMaxAgentSqliteWorkerStoreV2,
  type MaxAgentSqliteWorkerStore,
  type MaxAgentSqliteWorkerAuthorityV2,
  type MaxAgentSqliteWorkerStoreV2,
} from "../state/max-agent-worker-store.js";

export {
  ensureMaxAgentDatabaseSchema,
  resolveMaxAgentSqlitePath,
} from "../state/max-agent-db.js";
export { withMaxAgentDatabaseReadOnly } from "../state/max-agent-db-readonly.js";
export { withFreshMaxAgentDatabaseReadOnly } from "../state/max-agent-db-readonly-open.js";
export { readMaxAgentDatabaseIdentity } from "../state/max-agent-db-identity.js";
export {
  captureMaxAgentDatabaseExecution,
  supportsMaxAgentDatabaseExecution,
} from "../state/max-agent-execution.js";
export type { MaxAgentDatabaseExecution } from "../state/max-agent-execution-contract.js";
export { assertMaxAgentDatabaseForMaintenance } from "../state/max-agent-db-maintenance.js";
export { ensureMaxAgentStandingIntentsSchema } from "../state/max-agent-standing-intents-schema.js";
export {
  compileSqliteQueryBindings,
  enableNodeSqliteKyselyStatementCache,
  sqliteStringSet,
} from "../infra/kysely-sync.js";
export { resolveExistingSqliteFileUri } from "../infra/node-sqlite.js";
export { withSqliteReadOnlyInspection } from "../infra/sqlite-maintenance-inspection.js";
export {
  prepareSqliteReadOnlyLocation,
  prepareSqliteReadOnlyLocationSync,
  startSqliteReadOnlyLocationAsync,
} from "../infra/sqlite-snapshot-source.js";
export { assertTransactionUsable } from "../infra/sqlite-transaction.js";
export {
  borrowMaxAgentDatabase,
  executeSqliteQuerySync,
  executeSqliteQueryTakeFirstSync,
  getNodeSqliteKysely,
  iterateSqliteQuerySync,
  openNodeSqliteDatabase,
  openMaxAgentDatabase,
  prepareSqliteQuerySync,
  runMaxAgentWriteAdmission,
  runSqliteImmediateTransaction,
  runSqliteImmediateTransactionSync,
  withMaxAgentDatabaseAsync,
  withMaxAgentDatabaseWrite,
} from "./sqlite-runtime-legacy.js";
export { tableExists } from "../state/max-state-db-schema-helpers.js";
