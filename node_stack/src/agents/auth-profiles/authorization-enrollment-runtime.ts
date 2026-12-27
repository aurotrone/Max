import { runtimeProcessEntrypoints } from "../../infra/runtime-process-entrypoints.js";
import { resolveRuntimeWorkerUrl } from "../../infra/runtime-worker-url.js";
import { stageSqliteTransactionState } from "../../infra/sqlite-post-commit.js";
import { createSqliteWorkerOperationAdmission } from "../../infra/sqlite-worker-operation-admission.js";
import { createSqliteWorkerWriteAdmission } from "../../infra/sqlite-worker-store.js";
import { runMaxAgentWriteTransaction } from "../../state/max-agent-db.js";
import { captureMaxAgentDatabaseExecutionAsync } from "../../state/max-agent-execution.js";
import { openMaxAgentSqliteWorkerStore } from "../../state/max-agent-worker-store.js";
import type { MaxStateWorkerContext } from "../../state/max-state-worker-context.types.js";
import { runMaxStateWorkerOperation } from "../../state/max-state-worker-store.js";
import { enrollAuthProfileAuthorizationInDatabase } from "./authorization-enrollment.js";
import type {
  AuthProfileAuthorizationEnrollment,
  AuthProfileAuthorizationOperations,
} from "./authorization-enrollment.js";
import { fenceAuthProfileAuthorizationWrite } from "./authorization-observation.js";
import { noteAuthProfileFileWrite } from "./file-state.js";

export async function enrollOwnedAuthProfileAuthorization(params: {
  databasePath: string;
  agentId?: string;
  env: NodeJS.ProcessEnv;
  context: MaxStateWorkerContext;
  input: AuthProfileAuthorizationEnrollment;
  assertCurrent: () => void;
}): Promise<void> {
  const { databasePath, assertCurrent } = params;
  let settle: ReturnType<typeof fenceAuthProfileAuthorizationWrite> | undefined;
  let receipt:
    | AuthProfileAuthorizationOperations["authProfiles.enrollAuthorization"]["output"]
    | undefined;
  let settled: Promise<void> | undefined;
  try {
    if (params.agentId === undefined) {
      const factory = createSqliteWorkerWriteAdmission(
        (request) => {
          assertCurrent();
          if (request.stage === "commit") {
            settle ??= fenceAuthProfileAuthorizationWrite(databasePath);
          }
        },
        [databasePath],
      );
      receipt = await runMaxStateWorkerOperation(
        params.context,
        (scope) => scope.execute({ type: "authProfiles.enrollAuthorization", input: params.input }),
        {
          assertCurrent,
          createAdmission(retained) {
            const binding = factory(retained);
            settled = retained.settled.then((outcome) => {
              settle?.(outcome.kind !== "unknown");
            });
            return binding;
          },
        },
      );
    } else if (params.context.maintenanceScope?.ownsSchemaMaintenance) {
      receipt = runMaxAgentWriteTransaction(
        ({ db }) => {
          assertCurrent();
          const result = enrollAuthProfileAuthorizationInDatabase(db, "agent", params.input);
          stageSqliteTransactionState(db, {
            stage() {},
            prepareCommit() {
              assertCurrent();
              settle ??= fenceAuthProfileAuthorizationWrite(databasePath);
            },
            commit: () => settle?.(true, result.raw),
            rollback: () => settle?.(true),
            invalidate() {
              settle ??= fenceAuthProfileAuthorizationWrite(databasePath);
              settle(false);
            },
          });
          return result;
        },
        { agentId: params.agentId, path: databasePath, env: params.env },
        {
          operationLabel: "auth-profiles.doctor-enroll-authorization",
          repairAdmission: { assertCurrent, integrityTables: ["auth_profile_store"] },
        },
      );
      noteAuthProfileFileWrite(databasePath);
    } else {
      const options = { agentId: params.agentId, path: databasePath, env: params.env };
      const execution = await captureMaxAgentDatabaseExecutionAsync(options);
      try {
        await execution.prepare({
          assertCurrent,
          createAdmission(binding) {
            return () => ({
              nativeLocations: binding.nativeLocations,
              admission: createSqliteWorkerOperationAdmission((request, grant) => {
                assertCurrent();
                binding.authorize(request);
                if (!grant()) {
                  throw new Error("Auth profile enrollment lost admission");
                }
              }, binding.attachment),
            });
          },
        });
        assertCurrent();
        const worker = await openMaxAgentSqliteWorkerStore<AuthProfileAuthorizationOperations>(
          options,
          { execution },
          {
            moduleUrl: resolveRuntimeWorkerUrl(runtimeProcessEntrypoints.authProfileInlineUsage),
            input: {},
            assertAdmission(request) {
              assertCurrent();
              if (request.stage === "commit") {
                settle ??= fenceAuthProfileAuthorizationWrite(databasePath);
              }
              return request;
            },
          },
        );
        try {
          receipt = await worker.execute(
            { type: "authProfiles.enrollAuthorization", input: params.input },
            assertCurrent,
          );
          noteAuthProfileFileWrite(databasePath);
          settle?.(true, receipt.raw);
        } finally {
          await worker.close();
        }
      } finally {
        await execution.release();
      }
    }
  } finally {
    await settled;
    settle?.(receipt !== undefined, receipt?.raw);
  }
}
