import { requestSqliteWorkerOperationAdmission } from "../../infra/sqlite-worker-operation-admission.js";
import {
  runMaxStateWriteTransaction,
  type MaxStateDatabaseOptions,
} from "../../state/max-state-db.js";
import { withSandboxRegistryWorkerReceipt } from "./registry-publication.js";
import {
  insertSandboxRegistryRowIfMissingInDatabase,
  type SandboxRegistryInsert,
} from "./registry.kernel.js";

export function importSandboxRegistryRow(
  row: SandboxRegistryInsert,
  options: MaxStateDatabaseOptions,
): void {
  runMaxStateWriteTransaction(
    ({ db }) =>
      withSandboxRegistryWorkerReceipt(db, () => {
        requestSqliteWorkerOperationAdmission({ stage: "transaction", facts: undefined });
        insertSandboxRegistryRowIfMissingInDatabase(db, row);
        requestSqliteWorkerOperationAdmission({ stage: "commit", facts: undefined });
      }),
    options,
  );
}
