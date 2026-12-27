import { safeParseJsonRecord } from "@max/normalization-core/json-coercion";
import { executeSqliteQuerySync, getNodeSqliteKysely } from "../../infra/kysely-sync.js";
import type { EngineConnection } from "../../infra/sql-connection.js";
import { withSqliteDatabaseWriteScope } from "../../infra/sqlite-database-admission.js";
import { isLockOwnerDefinitelyStale } from "../../infra/stale-lock-file.js";
import { getFileLockProcessStartTime } from "../../shared/pid-alive.js";
import type { DB } from "../../state/max-state-db.generated.js";
import {
  readMaxStateLease,
  releaseMaxStateLeaseInTransaction,
  stateLeaseWriteScope,
} from "../../state/max-state-lease-store.js";
import type { SandboxRegistryLock } from "./registry.kernel.js";

function leaseIdentity({ containerName, owner }: SandboxRegistryLock) {
  return { scope: "sandbox-registry", key: containerName, owner };
}

let processStartTime: number | null | undefined;

export function acquireSandboxRegistryLockInDatabase(
  db: EngineConnection,
  lock: SandboxRegistryLock,
): boolean {
  const identity = leaseIdentity(lock);
  return withSqliteDatabaseWriteScope(db, [stateLeaseWriteScope(identity)], () => {
    const current = readMaxStateLease(db, identity);
    if (current) {
      const payload = safeParseJsonRecord(current.payloadJson ?? "") ?? null;
      if (!isLockOwnerDefinitelyStale({ payload })) {
        return false;
      }
      releaseMaxStateLeaseInTransaction(db, { ...identity, owner: current.owner });
    }
    if (processStartTime === undefined) {
      processStartTime = getFileLockProcessStartTime(process.pid);
    }
    const now = Date.now();
    const result = executeSqliteQuerySync(
      db,
      getNodeSqliteKysely<Pick<DB, "state_leases">>(db)
        .insertInto("state_leases")
        .values({
          scope: identity.scope,
          lease_key: identity.key,
          owner: identity.owner,
          expires_at: null,
          heartbeat_at: null,
          payload_json: JSON.stringify({
            pid: process.pid,
            starttime: processStartTime ?? undefined,
          }),
          created_at: now,
          updated_at: now,
        })
        .onConflict((conflict) => conflict.columns(["scope", "lease_key"]).doNothing()),
    );
    return result.numAffectedRows === 1n;
  });
}

export function releaseSandboxRegistryLockInDatabase(
  db: EngineConnection,
  lock: SandboxRegistryLock,
): void {
  releaseMaxStateLeaseInTransaction(db, leaseIdentity(lock));
}
