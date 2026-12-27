export const openAuroIdProfileProvider = "max.id";

export type MaxIdProfileRoleAssignment = {
  accountId: string;
  profileId: string;
  role: string;
  onlyIfUnassigned: boolean;
};

export const openAuroIdInvitePlaceholderProvider = "max.id.invite";

export type MaxIdUserProfileInput = {
  accountId: string;
  name?: string | null;
  email?: string | null;
};

export type MaxIdUserProfiles = Record<
  string,
  { id: string; displayName: string | null; email: string | null }
>;

export type MaxIdProfileDisplayMetadata = {
  kind: "max-id-display";
  email: string | null;
};
