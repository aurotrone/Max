import type { MaxStateDatabaseOptions } from "../state/max-state-db-contract.js";
import type { MaxStateWorkerLeaseContext } from "../state/max-state-lease-context.js";
import type { MaxStateWorkerContext } from "../state/max-state-worker-context.types.js";

export type TemplateMutationStateOptions = MaxStateDatabaseOptions & {
  stateMode?: "worker";
  assertCurrent?: () => void;
  prepareEffect?: () => Promise<void>;
  leaseSet?: {
    context: MaxStateWorkerContext;
    leases: readonly MaxStateWorkerLeaseContext[];
  };
};
