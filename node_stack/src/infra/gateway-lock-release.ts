import type { MaxDatabaseMaintenanceScope } from "../state/max-state-db-async-lifecycle.js";
import {
  joinMaxStateDatabaseBorrowers,
  releaseMaxStateDatabaseCustody,
} from "../state/max-state-db-cache.js";
import type { GatewayLockRole } from "./gateway-lock-payload.js";
import type { GatewayOwnerLease } from "./gateway-owner-lease.js";

export async function drainGatewayLockResources(
  lease: GatewayOwnerLease | undefined,
  maintenance: Pick<MaxDatabaseMaintenanceScope, "close"> | undefined,
  role: GatewayLockRole,
): Promise<void> {
  if (role !== "gateway") {
    await lease?.release();
    await maintenance?.close();
    return;
  }
  await joinMaxStateDatabaseBorrowers();
  await maintenance?.close();
  await releaseMaxStateDatabaseCustody(lease?.release);
}
