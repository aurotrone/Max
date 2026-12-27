import { withExistingMaxStateDatabaseReadOnly } from "./max-state-db-readonly.js";
import { tableExists } from "./max-state-db-schema-helpers.js";
import type { MaxStateDatabaseOptions } from "./max-state-db.js";
import {
  projectUserProfileDisplays,
  selectHasMultipleSessionSharingIdentities,
  selectUserProfileIdentityInDatabase,
  selectUserProfileDisplaysInDatabase,
} from "./user-profile-identity.read.js";
import type { UserProfileDisplay } from "./user-profiles.types.js";

export function getUserProfileDisplaysNative(
  profileIds: readonly string[],
  options: MaxStateDatabaseOptions = {},
): Map<string, UserProfileDisplay | undefined> {
  const ids = [...new Set(profileIds)];
  if (!ids.length) {
    return new Map();
  }
  return (
    withExistingMaxStateDatabaseReadOnly(({ db }) => {
      if (!tableExists(db, "user_profiles")) {
        return new Map();
      }
      const rows = selectUserProfileDisplaysInDatabase(db, ids);
      return projectUserProfileDisplays(ids, (id) => rows.get(id));
    }, options) ?? new Map()
  );
}

export function readUserProfileAliasesNative(
  profileId: string,
  options: MaxStateDatabaseOptions = {},
): ReadonlySet<string> {
  const identity = withExistingMaxStateDatabaseReadOnly(
    ({ db }) =>
      tableExists(db, "user_profiles")
        ? selectUserProfileIdentityInDatabase(db, profileId)
        : undefined,
    options,
  );
  return new Set([profileId, ...(identity?.aliases ?? [])]);
}

/** @deprecated Synchronous SDK tool construction only; runtime prepares the profile catalog. */
export function hasMultipleSessionSharingIdentitiesNative(
  options: MaxStateDatabaseOptions = {},
): boolean {
  return (
    withExistingMaxStateDatabaseReadOnly(
      ({ db }) => tableExists(db, "user_profiles") && selectHasMultipleSessionSharingIdentities(db),
      options,
    ) ?? false
  );
}
