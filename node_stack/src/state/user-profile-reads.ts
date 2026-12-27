import { executeExistingMaxStateRead } from "./max-state-db-readonly.js";
import type { MaxStateDatabaseOptions } from "./max-state-db.js";
import { resolveDatabasePath } from "./max-state-db.paths.js";
import { captureMaxStateWorkerContext } from "./max-state-worker-context.js";
import { captureUserProfileAuthorityRead } from "./user-profile-events.js";
import {
  isUserProfileCatalogReady,
  prepareUserProfileCatalog,
  readUserProfileSnapshot,
} from "./user-profile-list.js";
import type { CachedGitHubIdentity, CachedGitHubIdentityBinding } from "./user-profiles.types.js";

type ProfileReadOptions = Pick<MaxStateDatabaseOptions, "path" | "env">;

export class UserProfileDisclosureChangedError extends Error {}

export async function prepareCurrentUserProfileIdentity(
  profileId: string,
  options: ProfileReadOptions = {},
) {
  const context = captureMaxStateWorkerContext(options);
  const authority = await captureUserProfileAuthorityRead(context.admission);
  const reply = await executeExistingMaxStateRead(
    { path: context.admission.databasePath, env: context.environment },
    { type: "userProfiles.identity", profileId },
    { context, current: true },
  );
  const profile = reply?.profile;
  const isCurrent = authority.bind([profileId, profile?.profileId ?? profileId]);
  const assertCurrent = () => {
    if (!isCurrent?.()) {
      throw new UserProfileDisclosureChangedError(
        "Profile identity changed while preparing disclosure. Retry the request.",
      );
    }
  };
  assertCurrent();
  return { profile, assertCurrent };
}

export async function prepareCurrentUserProfileAliases(
  profileId: string,
  options: ProfileReadOptions = {},
) {
  const context = captureMaxStateWorkerContext(options);
  const authority = await captureUserProfileAuthorityRead(context.admission, undefined, "identity");
  const catalog = await prepareUserProfileCatalog({
    ...options,
    path: context.admission.databasePath,
  });
  let profile;
  try {
    profile = catalog.readCurrentIdentity(profileId);
  } finally {
    catalog.release();
  }
  const isCurrent = authority.bind([profileId, profile?.profileId ?? profileId]);
  const assertCurrent = () => {
    if (!isCurrent?.()) {
      throw new UserProfileDisclosureChangedError(
        "Profile aliases changed while preparing disclosure. Retry the request.",
      );
    }
  };
  assertCurrent();
  return { aliases: new Set(profile?.aliases ?? [profileId]), assertCurrent };
}

export async function resolveCanonicalCachedGitHubIdentity(
  binding: CachedGitHubIdentityBinding,
  options: ProfileReadOptions = {},
): Promise<CachedGitHubIdentity | undefined> {
  const pathname = resolveDatabasePath(options);
  if ("email" in binding && isUserProfileCatalogReady(pathname)) {
    const catalog = await prepareUserProfileCatalog(options);
    try {
      return catalog.readCurrentGitHubEmailIdentity(binding.accountId, binding.email);
    } finally {
      catalog.release();
    }
  }
  const reply = await executeExistingMaxStateRead(options, {
    type: "userProfiles.githubIdentity.cached",
    ...binding,
  });
  if (!reply) {
    return undefined;
  }
  return reply.identity;
}

export async function listProfiles(options: ProfileReadOptions = {}) {
  return (await readUserProfileSnapshot(undefined, options)).profiles;
}

export async function readUserProfileDirectory(limit: number, options: ProfileReadOptions = {}) {
  const context = captureMaxStateWorkerContext(options);
  const { executeMaxStateWorker } = await import("./max-state-worker-store.js");
  return await executeMaxStateWorker(context, {
    type: "userProfiles.directory",
    input: { limit },
  });
}
