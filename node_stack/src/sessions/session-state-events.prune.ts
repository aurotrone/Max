import { createSqliteWorkerWriteAdmission } from "../infra/sqlite-worker-store.js";
import { createSubsystemLogger } from "../logging/subsystem.js";
import type { MaxStateDatabaseOptions } from "../state/max-state-db.js";
import { captureMaxStateWorkerContext } from "../state/max-state-worker-context.js";
import type { MaxStateWorkerContext } from "../state/max-state-worker-context.types.js";
import { runMaxStateWorkerOperation } from "../state/max-state-worker-store.js";
import { beginAmbientWatchPrune } from "./session-state-events.ambient-read.js";

const SESSION_STATE_PRUNE_INTERVAL_MS = 60 * 60_000;
const log = createSubsystemLogger("sessions/state-events");
let lastPruneAt = 0;
let prunePending: Promise<void> | undefined;

function reportPruneFailure(error: unknown): void {
  log.warn(`failed to prune session state history: ${String(error)}`);
}

export async function pruneSessionStateEvents(
  options: Pick<MaxStateDatabaseOptions, "path" | "env"> & {
    now?: number;
    force?: true;
    context?: MaxStateWorkerContext;
    execute?: () => Promise<void>;
  } = {},
): Promise<void> {
  const now = options.now ?? Date.now();
  if (!options.force && (prunePending || now - lastPruneAt <= SESSION_STATE_PRUNE_INTERVAL_MS)) {
    return;
  }
  try {
    const context = options.context ?? captureMaxStateWorkerContext(options);
    for (let pending = prunePending; pending; pending = prunePending) {
      await pending;
    }
    const finishPrune = beginAmbientWatchPrune(context.admission.identity.key);
    prunePending = Promise.resolve()
      .then(() =>
        options.execute
          ? options.execute()
          : runMaxStateWorkerOperation(
              context,
              (scope) => scope.execute({ type: "sessionState.prune", input: { now } }),
              {
                createAdmission: createSqliteWorkerWriteAdmission(
                  () => context.admission.assertCurrent(),
                  [context.admission.databasePath],
                ),
              },
            ),
      )
      .then(() => {
        lastPruneAt = Math.max(lastPruneAt, now);
      })
      .catch(reportPruneFailure)
      .finally(() => {
        finishPrune();
        prunePending = undefined;
      });
    await prunePending;
  } catch (error) {
    reportPruneFailure(error);
  }
}
