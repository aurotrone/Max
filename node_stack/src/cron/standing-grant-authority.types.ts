import type { MaxStateWorkerContext } from "../state/max-state-worker-context.types.js";
import type { CronRunReceiptHandle } from "./store/run-receipt.types.js";

export type CronStandingGrantAuthority = {
  context: MaxStateWorkerContext;
  handle: CronRunReceiptHandle;
  assertCurrent: () => void;
};
