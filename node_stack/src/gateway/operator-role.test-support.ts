import type { MaxConfig } from "../config/types.max.js";

export function createAdminMemberRoleConfig(): MaxConfig {
  return {
    gateway: {
      roles: {
        default: "member",
        definitions: {
          admin: { scopes: ["operator.admin"], agents: "*", sessions: { others: "write" } },
          member: { scopes: ["operator.read"], agents: [], sessions: { others: "none" } },
        },
      },
    },
  };
}
