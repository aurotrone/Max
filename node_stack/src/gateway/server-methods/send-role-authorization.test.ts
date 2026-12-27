import { afterEach, expect, it } from "vitest";
import {
  clearRuntimeConfigSnapshot,
  setRuntimeConfigSnapshot,
} from "../../config/runtime-snapshot.js";
import type { GatewayOperatorRoleDefinition } from "../../config/types.gateway.js";
import type { MaxConfig } from "../../config/types.max.js";
import { linkMaxIdUserProfile } from "../../state/user-profile-max-id.worker.js";
import { setUserProfileRole } from "../../state/user-profile-writes.worker.js";
import { ensureProfileForEmail } from "../../state/user-profiles.js";
import { withMaxTestState } from "../../test-utils/max-test-state.js";
import {
  type MaxIdTunnelPrincipal,
  setMaxIdTunnelPrincipalLookup,
  setMaxIdMemberAccountLookup,
} from "../max-id/tunnel-principal.js";
import { gatewayConnect, gatewayProfile } from "../server/client-fixtures.test-support.js";
import { authorizeMessageActionSendAgent } from "./send-role-authorization.js";

afterEach(() => {
  setMaxIdTunnelPrincipalLookup(undefined);
  setMaxIdMemberAccountLookup(undefined);
  clearRuntimeConfigSnapshot();
});

it.each([undefined, "operator"])(
  "enforces the canonical profile agent ceiling with named-role default %s",
  async (defaultRole) => {
    await withMaxTestState({ scenario: "minimal", prepareProfileCatalog: true }, async () => {
      const profile = ensureProfileForEmail("send-member@example.test");
      setUserProfileRole(profile.id, "operator");
      linkMaxIdUserProfile({ profileId: profile.id, accountId: "member", email: null }, {});
      setMaxIdMemberAccountLookup((accountId) => accountId === "member");
      const role: GatewayOperatorRoleDefinition = {
        scopes: ["operator.write"],
        agents: [],
        sessions: { others: "none" },
      };
      const cfg: MaxConfig = {
        gateway: {
          maxId: { enabled: true },
          roles: {
            default: defaultRole,
            definitions: { operator: role },
          },
        },
      };
      const principal: MaxIdTunnelPrincipal = {
        kind: "member",
        peerKey: "iroh:member",
        accountId: "member",
        role: "untrusted-membership-label",
      };
      setRuntimeConfigSnapshot(cfg);
      setMaxIdTunnelPrincipalLookup(() => principal);
      const client = {
        connect: gatewayConnect(["operator.write"]),
        authenticatedUserProfile: gatewayProfile(profile.id),
        internal: { maxIdPrincipal: principal },
      };
      for (const agentId of [undefined, "main"]) {
        expect(authorizeMessageActionSendAgent({ cfg, client, agentId })).toMatchObject({
          code: "FORBIDDEN",
        });
      }
      role.agents = ["main"];
      expect(authorizeMessageActionSendAgent({ cfg, client, agentId: "main" })).toBeUndefined();
    });
  },
);

it.each(["local", "owner", "member"] as const)(
  "keeps unrestricted %s sends independent of implicit agent selection",
  async (kind) => {
    await withMaxTestState({ scenario: "minimal", prepareProfileCatalog: true }, async () => {
      const profile = ensureProfileForEmail("send-unrestricted@example.test");
      setUserProfileRole(profile.id, "operator");
      const cfg: MaxConfig = {
        agents: { entries: { first: {}, second: {} } },
        gateway: {
          roles: {
            default: "operator",
            definitions: {
              operator: { scopes: ["operator.write"], agents: "*", sessions: { others: "none" } },
            },
          },
        },
      };
      setRuntimeConfigSnapshot(cfg);
      const principal: MaxIdTunnelPrincipal =
        kind === "member"
          ? { kind, peerKey: "iroh:member", accountId: "member", role: "operator" }
          : { kind: "owner", peerKey: "iroh:owner" };
      setMaxIdTunnelPrincipalLookup(() => principal);
      const client = {
        connect: gatewayConnect(["operator.write"]),
        authenticatedUserProfile: gatewayProfile(profile.id),
        ...(kind === "local" ? {} : { internal: { maxIdPrincipal: principal } }),
      };
      expect(authorizeMessageActionSendAgent({ cfg, client })).toBeUndefined();
    });
  },
);
