import {
  executeExistingMaxStateRead,
  withArtifactPreservingStateReads,
} from "../state/max-state-db-readonly.js";
import type { MaxStateWorkerContext } from "../state/max-state-worker-context.types.js";
import { runMaxStateWorkerOperation } from "../state/max-state-worker-store.js";
import { createSqliteWorkerWriteAdmission } from "./sqlite-worker-store.js";
import type { UpdateRunLedgerOptions } from "./update-run-codec.js";
import type { InterruptedUpdateSettlement } from "./update-run-interruption-contract.js";

export async function readInterruptedUpdateCandidateAsync(
  options: UpdateRunLedgerOptions,
  context?: MaxStateWorkerContext,
) {
  const reply = await withArtifactPreservingStateReads(() =>
    executeExistingMaxStateRead(
      options,
      { type: "updateRuns.interruptedCandidate" },
      { context, preferIndependentWarmRead: true },
    ),
  );
  if (!reply) {
    return undefined;
  }
  return reply.run;
}

export function persistInterruptedUpdateObservationAsync(
  context: MaxStateWorkerContext,
  input: InterruptedUpdateSettlement,
  signal?: AbortSignal,
) {
  const assertCurrent = () => {
    context.admission.assertCurrent();
    signal?.throwIfAborted();
  };
  return runMaxStateWorkerOperation(
    context,
    (scope) => scope.execute({ type: "updateRuns.reconcileInterrupted", input }),
    {
      existingOnly: true,
      assertCurrent,
      createAdmission: createSqliteWorkerWriteAdmission(assertCurrent, [
        context.admission.databasePath,
      ]),
    },
  );
}
