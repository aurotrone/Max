import { afterEach } from "vitest";
import type { MaxStateDatabaseOptions } from "../state/max-state-db.js";
import { prepareUserProfileCatalog } from "../state/user-profile-list.js";
import { ensureUserProfilesSchema } from "../state/user-profiles-schema.js";

export async function prepareUserProfileCatalogForTest(options: MaxStateDatabaseOptions = {}) {
  ensureUserProfilesSchema(options);
  return await prepareUserProfileCatalog(options);
}
export function useUserProfileCatalogForTest() {
  const releases = new Set<() => void>();
  afterEach(() => {
    for (const release of releases) {
      release();
    }
    releases.clear();
  });
  return async (options?: MaxStateDatabaseOptions) => {
    const catalog = await prepareUserProfileCatalogForTest(options);
    releases.add(catalog.release);
    return catalog;
  };
}
