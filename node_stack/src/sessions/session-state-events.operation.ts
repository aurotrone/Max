import { assertSessionEntriesCurrentAdmission } from "../config/sessions/session-entry-current-admission.js";
import type { SessionEntriesCurrentCheck } from "../config/sessions/session-entry-current.types.js";
import { createSqliteWorkerOperationAdmission } from "../infra/sqlite-worker-operation-admission.js";
import type { MaxStateDatabaseOptions } from "../state/max-state-db.js";
import type { MaxStateWorkerContext } from "../state/max-state-worker-context.types.js";
import { runMaxStateWorkerOperation } from "../state/max-state-worker-store.js";

export type SessionWatchOptions = Pick<MaxStateDatabaseOptions, "path" | "env"> & {
  now?: number;
  assertCurrent?: () => void;
  sessionEntriesCurrent?: SessionEntriesCurrentCheck;
};

export function runSessionWatchOperation<T>(
  context: MaxStateWorkerContext,
  operation: Parameters<typeof runMaxStateWorkerOperation<T>>[1],
  assertCurrent: () => void,
  sessionEntriesCurrent?: SessionEntriesCurrentCheck,
): Promise<T> {
  return runMaxStateWorkerOperation(context, operation, {
    assertCurrent,
    createAdmission: () => ({
      nativeLocations: [context.admission.databasePath],
      admission: createSqliteWorkerOperationAdmission((request, grant) => {
        if (
          request.stage !== "prepare" &&
          request.stage !== "transaction" &&
          request.stage !== "commit"
        ) {
          throw new Error("Session watch operation requires worker admission");
        }
        context.admission.assertCurrent();
        assertSessionEntriesCurrentAdmission(request, sessionEntriesCurrent);
        assertCurrent();
        grant();
      }),
    }),
  });
}
