import { executeExistingMaxStateRead } from "../state/max-state-db-readonly.js";
import type { MaxStateDatabaseOptions } from "../state/max-state-db.js";
import { captureMaxStateWorkerContext } from "../state/max-state-worker-context.js";
import type { MaxStateWorkerContext } from "../state/max-state-worker-context.types.js";
import { runMaxStateWorkerOperation } from "../state/max-state-worker-store.js";
import type { CronScratchReadCommand, CronScratchSnapshot } from "./scratch-contract.js";
import { prepareMutableCronStoreKey } from "./store/paths.js";

type CronScratchReadAdmission = {
  context?: MaxStateWorkerContext;
  assertCurrent?: () => void;
  signal?: AbortSignal;
};

export async function readCronScratchSnapshot(
  storePath: string,
  selector: CronScratchReadCommand["selector"],
  options: Pick<MaxStateDatabaseOptions, "path" | "env"> = {},
  admission?: CronScratchReadAdmission,
): Promise<CronScratchSnapshot | undefined> {
  const context = admission?.context ?? captureMaxStateWorkerContext(options);
  const selected = { ...selector };
  const storeKey = await prepareMutableCronStoreKey(storePath, context, options.env);
  return readCronScratchSnapshotByKey(storeKey, selected, options, { ...admission, context });
}

export async function readCronScratchSnapshotByKey(
  storeKey: string,
  selector: CronScratchReadCommand["selector"],
  options: Pick<MaxStateDatabaseOptions, "path" | "env"> = {},
  admission?: CronScratchReadAdmission,
): Promise<CronScratchSnapshot | undefined> {
  const context = admission?.context ?? captureMaxStateWorkerContext(options);
  const command: CronScratchReadCommand = {
    type: "cron.scratch",
    storeKey,
    selector: { ...selector },
  };
  const callerCurrent = admission?.assertCurrent;
  const signal = admission?.signal;
  const assertCurrent = () => {
    signal?.throwIfAborted();
    context.admission.assertCurrent();
    callerCurrent?.();
    context.admission.assertCurrent();
  };
  assertCurrent();
  await runMaxStateWorkerOperation(context, async () => assertCurrent(), { assertCurrent });
  assertCurrent();
  const reply = await executeExistingMaxStateRead(
    { path: context.admission.databasePath, env: context.environment },
    command,
    { context, current: true, signal },
  );
  assertCurrent();
  if (!reply) {
    throw new Error("Cron scratch read did not return its admitted snapshot");
  }
  return reply.snapshot;
}
