import { resolveGitHubHost } from "../../agents/github-host-runtime.js";
import { createSqliteWorkerOperationAdmission } from "../../infra/sqlite-worker-operation-admission.js";
import { executeExistingMaxStateRead } from "../../state/max-state-db-readonly.js";
import { captureMaxStateWorkerContext } from "../../state/max-state-worker-context.js";
import { runMaxStateWorkerOperation } from "../../state/max-state-worker-store.js";
import type { PreparedPoolPresenceDemand } from "./prepared-pool-presence.types.js";

export async function readPreparedPoolPresenceDemand(): Promise<
  PreparedPoolPresenceDemand | undefined
> {
  const reply = await executeExistingMaxStateRead(
    {},
    { type: "preparedPoolPresence.read", input: undefined },
  );
  return reply?.demand;
}

export function writePreparedPoolPresenceDemand(
  value: PreparedPoolPresenceDemand | null,
  assertCurrent: () => void,
): Promise<PreparedPoolPresenceDemand | undefined> {
  const host = value ? resolveGitHubHost() : undefined;
  const assertSelected = () => {
    assertCurrent();
    if (
      value &&
      (resolveGitHubHost() !== host || new URL(value.project.source.url).hostname !== host)
    ) {
      throw new Error("Prepared-pool presence demand is invalid");
    }
  };
  const context = captureMaxStateWorkerContext();
  return runMaxStateWorkerOperation(
    context,
    (scope) =>
      scope.execute({
        type: "preparedPoolPresence.write",
        input: value,
      }),
    {
      assertCurrent: assertSelected,
      createAdmission: () => ({
        nativeLocations: [context.admission.databasePath],
        admission: createSqliteWorkerOperationAdmission((request, grant) => {
          if (request.stage !== "transaction" && request.stage !== "commit") {
            throw new Error("Prepared-pool presence demand requires transaction admission");
          }
          context.admission.assertCurrent();
          assertSelected();
          grant();
        }),
      }),
    },
  );
}
