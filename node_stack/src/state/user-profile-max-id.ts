import { executeExistingMaxStateRead } from "./max-state-db-readonly.js";
import type { MaxStateDatabaseOptions } from "./max-state-db.js";
import type { MaxIdUserProfiles } from "./user-profile-max-id.types.js";

export {
  ensureCanonicalUserProfileForMaxIdIdentity,
  linkCanonicalMaxIdUserProfile,
  unlinkCanonicalMaxIdUserProfile,
} from "./user-profile-writes.js";

export async function readMaxIdInviteProfiles(
  options: Pick<MaxStateDatabaseOptions, "path" | "env"> = {},
): Promise<Array<{ id: string; displayName: string | null }>> {
  const reply = await executeExistingMaxStateRead(
    options,
    { type: "userProfiles.openAuroId.inviteCandidates", input: {} },
    { current: true },
  );
  return reply?.profiles ?? [];
}

export async function readMaxIdUserProfiles(
  accountIds: readonly string[],
  options: Pick<MaxStateDatabaseOptions, "path" | "env"> = {},
): Promise<MaxIdUserProfiles> {
  if (!accountIds.length) {
    return {};
  }
  const reply = await executeExistingMaxStateRead(
    options,
    { type: "userProfiles.openAuroId.read", input: { accountIds: [...accountIds] } },
    { current: true },
  );
  return reply?.profiles ?? {};
}

export async function readMaxIdLinkedProfile(
  accountId: string,
  options: Pick<MaxStateDatabaseOptions, "path" | "env"> = {},
): Promise<{ profileId: string; updatedAt: number } | null> {
  const reply = await executeExistingMaxStateRead(
    options,
    { type: "userProfiles.openAuroId.linkedProfile", input: { accountId } },
    { current: true },
  );
  return reply?.profile ?? null;
}

export async function readMaxIdLinksOfProfile(
  profileId: string,
  options: Pick<MaxStateDatabaseOptions, "path" | "env"> = {},
): Promise<Array<{ accountId: string; email: string | null }>> {
  const reply = await executeExistingMaxStateRead(
    options,
    { type: "userProfiles.openAuroId.linksOf", input: { profileId } },
    { current: true },
  );
  return reply?.links ?? [];
}
