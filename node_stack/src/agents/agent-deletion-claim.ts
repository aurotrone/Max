import { isRecord } from "@max/normalization-core/record-coerce";
import {
  createSqliteWorkerOperationAdmission,
  observeSqliteWorkerCommittedFacts,
} from "../infra/sqlite-worker-operation-admission.js";
import { normalizeAgentId } from "../routing/session-key.js";
import { sessionChanges } from "../sessions/session-row-changes.js";
import { withAgentDeletionJournalPublication } from "../state/agent-deletion-journal-publication.js";
import type { MaxStateDatabaseOptions } from "../state/max-state-db-contract.js";
import { captureMaxStateWorkerContext } from "../state/max-state-worker-context.js";
import { runMaxStateWorkerOperation } from "../state/max-state-worker-store.js";

export function claimCompletedAgentDeletion(
  agentId: string,
  operationId: string,
  options: MaxStateDatabaseOptions = {},
): Promise<boolean> {
  const context = captureMaxStateWorkerContext({
    ...options,
    path: options.database?.path ?? options.path,
  });
  return runMaxStateWorkerOperation(
    context,
    (scope) =>
      scope.execute({
        type: "agentDeletion.claimCompleted",
        input: {
          agentId: normalizeAgentId(agentId),
          operationId,
        },
      }),
    {
      assertCurrent: context.admission.assertCurrent,
      createAdmission: (retained) => {
        const admission = createSqliteWorkerOperationAdmission((request, grant) => {
          if (request.stage !== "transaction" && request.stage !== "commit") {
            throw new Error("Agent creation claim requires transaction admission");
          }
          context.admission.assertCurrent();
          grant();
        });
        const owner = withAgentDeletionJournalPublication(
          () => ({ admission, nativeLocations: [context.admission.databasePath] }),
          context,
        )(retained);
        observeSqliteWorkerCommittedFacts(admission, ({ facts }) => {
          if (
            !isRecord(facts) ||
            facts.kind !== "agent-deletion-claimed" ||
            facts.agentId !== normalizeAgentId(agentId) ||
            facts.operationId !== operationId ||
            typeof facts.claimed !== "boolean"
          ) {
            throw new Error("Agent creation claim lost its committed journal facts");
          }
          if (facts.claimed) {
            try {
              (context.assertPublicationCurrent ?? context.admission.assertCurrent)();
            } catch {
              return;
            }
            sessionChanges.emit({ all: true, scope: "stores" });
          }
        });
        return owner;
      },
    },
  );
}
