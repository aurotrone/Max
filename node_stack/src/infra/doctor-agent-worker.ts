import {
  captureMaxDatabaseMaintenanceResource,
  getMaxDatabaseMaintenanceScope,
} from "../state/max-state-db-async-lifecycle.js";
import { resolveMaxStateSqlitePath } from "../state/max-state-db.paths.js";

export async function runDoctorAgentWorker(
  env: NodeJS.ProcessEnv,
  agentId: string,
  operation: (assertCurrent: () => void) => Promise<void>,
  assertRepair?: () => void,
) {
  const scope = getMaxDatabaseMaintenanceScope();
  const pathname = resolveMaxStateSqlitePath(env);
  const assertCurrent = () => {
    assertRepair?.();
    scope?.assertAdmission();
    scope?.assertDatabaseAccess(pathname);
  };
  assertCurrent();
  if (!scope) {
    return operation(assertCurrent);
  }
  const resource = { agentId, pathname };
  scope.own(resource, "agent-resources", () => {});
  const owner = captureMaxDatabaseMaintenanceResource(resource, scope);
  await owner.runWorker(() =>
    operation(() => {
      owner.assertCurrent();
      assertCurrent();
    }),
  );
}
