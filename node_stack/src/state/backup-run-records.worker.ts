import {
  recordBackupRunInDatabase,
  type PreparedBackupRunRecord,
} from "./backup-run-records.kernel.js";
import { assertMaxStateDatabaseOwner } from "./max-state-db-maintenance.js";
import { withExistingMaxStateDatabaseArtifactPreservingReadOnly } from "./max-state-db-readonly.js";
import { isMaxStateDatabaseOpen } from "./max-state-db.js";
import type { WorkerWriteOperationContext } from "./worker-operation-registry.js";

export const backupRunOperations = {
  "backup.recordOutcome": (
    input: PreparedBackupRunRecord,
    context: WorkerWriteOperationContext,
  ) => {
    const options = context.stateOptions();
    if (!isMaxStateDatabaseOpen(options.path)) {
      const existing = withExistingMaxStateDatabaseArtifactPreservingReadOnly(({ db }) => {
        assertMaxStateDatabaseOwner(db, { pathname: options.path });
        return true;
      }, options);
      if (!existing) {
        return undefined;
      }
    }
    return context.write(({ db }) => recordBackupRunInDatabase(db, input));
  },
};
