import { executeExistingMaxStateRead } from "../../state/max-state-db-readonly.js";
import { captureMaxStateWorkerContext } from "../../state/max-state-worker-context.js";
import { runMaxStateWorkerOperation } from "../../state/max-state-worker-store.js";
import type { CronQuarantinedJob, QuarantinedCronConfigJob } from "../types-shared.js";
import { prepareMutableCronStoreKey, resolveCronStoreKeyAsync } from "./paths.js";
import { prepareCronQuarantineRegistration } from "./quarantine.kernel.js";

export async function loadCronQuarantinedJobs(
  storePath: string,
  env: NodeJS.ProcessEnv = process.env,
): Promise<CronQuarantinedJob[]> {
  const context = captureMaxStateWorkerContext({ env });
  const storeKey = await resolveCronStoreKeyAsync(storePath, env, context);
  const reply = await executeExistingMaxStateRead(
    { env: context.environment, path: context.admission.databasePath },
    { type: "cron.quarantine", storeKey },
    { context, current: true },
  );
  return reply?.entries ?? [];
}

export async function saveCronQuarantinedJobs(params: {
  storePath: string;
  entries: readonly (QuarantinedCronConfigJob | CronQuarantinedJob)[];
  nowMs: number;
}): Promise<void> {
  if (params.entries.length === 0) {
    return;
  }
  const context = captureMaxStateWorkerContext();
  const captured = structuredClone(params);
  const storeKey = await prepareMutableCronStoreKey(captured.storePath, context);
  const input = prepareCronQuarantineRegistration({ ...captured, storePath: storeKey });
  const assertCurrent = () => {
    context.admission.assertCurrent();
    context.maintenanceScope?.assertAdmission();
  };
  await runMaxStateWorkerOperation(context, (scope) => {
    assertCurrent();
    return scope.execute({ type: "cron.registerQuarantine", input });
  });
  assertCurrent();
}
