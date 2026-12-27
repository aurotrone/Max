import { getMaxDatabaseMaintenanceScope } from "./max-state-db-async-lifecycle.js";
import {
  executeExistingMaxStateRead,
  getActiveMaxStateDatabaseReadSnapshot,
} from "./max-state-db-readonly.js";
import { getExistingMaxStateSchemaPath } from "./max-state-db-schema-policy.js";
import type { MaxStateDatabaseOptions } from "./max-state-db.js";

const pendingReads = new Map<
  string,
  ReturnType<typeof executeExistingMaxStateRead<{ type: "userProfiles.catalog" }>>
>();

export function readUserProfileCatalogSnapshot(
  options: MaxStateDatabaseOptions,
  revision: { identityKey: string; profileRevision: number; bindingRevision: number },
) {
  const key =
    options.env ||
    options.database ||
    getMaxDatabaseMaintenanceScope() ||
    getExistingMaxStateSchemaPath() ||
    getActiveMaxStateDatabaseReadSnapshot(options)
      ? undefined
      : JSON.stringify([revision.identityKey, revision.profileRevision, revision.bindingRevision]);
  let pending = key && pendingReads.get(key);
  if (!pending) {
    pending = executeExistingMaxStateRead(
      options,
      { type: "userProfiles.catalog" },
      { current: true },
    ).finally(() => {
      if (key) {
        pendingReads.delete(key);
      }
    });
    if (key) {
      pendingReads.set(key, pending);
    }
  }
  return pending;
}
