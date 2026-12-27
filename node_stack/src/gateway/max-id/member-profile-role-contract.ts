import type { MaxIdProfileRoleAssignment } from "../../state/user-profile-max-id.types.js";
import type { UserProfileRoleChange } from "../../state/user-profile-writes.js";

export type PreparedMemberRole = {
  assignment: MaxIdProfileRoleAssignment;
  assertCurrent: () => void;
  onRoleCommitted: (change: UserProfileRoleChange) => void;
  settle: (recoveredCommit?: boolean) => Promise<void>;
};
