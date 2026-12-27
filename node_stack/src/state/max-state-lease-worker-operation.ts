import type { MaxStateWorkerLeaseContext } from "./max-state-lease-context.js";
import {
  withMaxStateLeaseWorkerAdmission,
  withMaxStateLeasesWorkerAdmission,
  type MaxStateLeaseWorkerAuthority,
} from "./max-state-lease-worker-owner.js";
import { loadMaxStateLeaseWorkerStore } from "./max-state-lease-worker-storage.js";
import type { MaxStateLeaseIdentity } from "./max-state-lease.types.js";
import type { MaxStateWorkerContext } from "./max-state-worker-context.types.js";
import type { DomainScope } from "./max-state-worker-store.types.js";

export { prepareMaxStateLeaseStorageRuntime as prepareMaxStateLeaseWorkerRuntime } from "./max-state-lease-worker-storage.js";

export function runWithMaxStateLeaseWorker<T>(
  lease: MaxStateWorkerLeaseContext,
  context: MaxStateWorkerContext,
  operation: (scope: DomainScope, identity: MaxStateLeaseIdentity) => Promise<T>,
  authority?: MaxStateLeaseWorkerAuthority,
): Promise<T> {
  return withMaxStateLeaseWorkerAdmission(
    lease,
    context.admission.databasePath,
    async (admission) => {
      const { runMaxStateWorkerOperation } = await loadMaxStateLeaseWorkerStore();
      return runMaxStateWorkerOperation(
        context,
        (scope) => operation(scope, admission.identity),
        {
          assertCurrent: admission.assertCurrent,
          createAdmission: admission.createAdmission,
          signal: authority?.signal,
        },
      );
    },
    authority,
  );
}

export function runWithMaxStateLeasesWorker<T>(
  leases: readonly MaxStateWorkerLeaseContext[],
  context: MaxStateWorkerContext,
  operation: (scope: DomainScope, identities: readonly MaxStateLeaseIdentity[]) => Promise<T>,
  authority?: MaxStateLeaseWorkerAuthority,
): Promise<T> {
  return withMaxStateLeasesWorkerAdmission(
    leases,
    context,
    async (admission) => {
      const { runMaxStateWorkerOperation } = await loadMaxStateLeaseWorkerStore();
      admission.assertCurrent();
      return runMaxStateWorkerOperation(
        context,
        (scope) => operation(scope, admission.identities),
        {
          assertCurrent: admission.assertCurrent,
          createAdmission: admission.createAdmission,
          signal: authority?.signal,
        },
      );
    },
    authority,
  );
}
