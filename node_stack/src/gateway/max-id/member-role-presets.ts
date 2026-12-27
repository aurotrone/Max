import { getRuntimeConfigSnapshot } from "../../config/runtime-snapshot.js";
import type { GatewayOperatorRoleDefinition } from "../../config/types.gateway.js";
import type { MaxConfig } from "../../config/types.js";
import { isMaxIdEnabled } from "../../shared/max-id-policy.js";
import {
  ADMIN_SCOPE,
  APPROVALS_SCOPE,
  QUESTIONS_SCOPE,
  READ_SCOPE,
  SESSION_READ_SCOPE,
  SESSION_WRITE_SCOPE,
  TALK_SCOPE,
  WRITE_SCOPE,
} from "../operator-scopes.js";
import type { MaxIdStatus } from "./service-status.js";

const MEMBER_ROLE_PRESETS: Record<
  "admin" | "operator" | "viewer" | "guest",
  GatewayOperatorRoleDefinition
> = {
  admin: {
    sessions: { others: "write" },
    agents: "*",
    scopes: [ADMIN_SCOPE],
  },
  operator: {
    sessions: { others: "write" },
    agents: "*",
    scopes: [READ_SCOPE, WRITE_SCOPE, APPROVALS_SCOPE, QUESTIONS_SCOPE, TALK_SCOPE],
  },
  guest: {
    sessions: { others: "invited", maxInvitedAccess: "send" },
    agents: "*",
    scopes: [SESSION_READ_SCOPE, SESSION_WRITE_SCOPE],
    sandbox: "required",
  },
  viewer: {
    sessions: { others: "view" },
    agents: "*",
    scopes: [SESSION_READ_SCOPE],
  },
};

function missingMemberRolePresets(config: MaxConfig) {
  return Object.entries(MEMBER_ROLE_PRESETS).filter(
    ([name]) => !Object.hasOwn(config.gateway?.roles?.definitions ?? {}, name),
  );
}

export function listMissingMemberRolePresets(config: MaxConfig): string[] {
  return missingMemberRolePresets(config).map(([name]) => name);
}

export function withMissingMemberRolePresets(config: MaxConfig): MaxConfig {
  if (!isMaxIdEnabled(config.gateway?.maxId)) {
    return config;
  }
  const roles = config.gateway?.roles;
  const missing = missingMemberRolePresets(config);
  if (!missing.length) {
    return config;
  }
  return {
    ...config,
    gateway: {
      ...config.gateway,
      roles: {
        ...roles,
        definitions: { ...roles?.definitions, ...structuredClone(Object.fromEntries(missing)) },
      },
    },
  };
}

export function createMemberRolePresetActivation(log: { warn: (message: string) => void }) {
  let active = false;
  let failure: string | undefined;
  let activationRequiresRestart = false;
  return {
    observeConfigApplication(this: void, config: MaxConfig, runtimeApplied: boolean): void {
      const liveConfig = getRuntimeConfigSnapshot();
      const liveDefinitions = liveConfig?.gateway?.roles?.definitions;
      activationRequiresRestart =
        !runtimeApplied &&
        isMaxIdEnabled(config.gateway?.maxId) &&
        (!isMaxIdEnabled(liveConfig?.gateway?.maxId) ||
          Object.keys(MEMBER_ROLE_PRESETS).some(
            (name) =>
              Object.hasOwn(config.gateway?.roles?.definitions ?? {}, name) &&
              !Object.hasOwn(liveDefinitions ?? {}, name),
          ));
    },
    status(status: MaxIdStatus): MaxIdStatus {
      if (activationRequiresRestart) {
        return {
          state: "failed",
          reason:
            "Restart the Gateway to finish turning on Max ID member roles; the saved config has not been applied.",
        };
      }
      return failure && status.state !== "off" ? { state: "failed", reason: failure } : status;
    },
    async reconcile(enabled: boolean): Promise<boolean> {
      if (active === enabled) {
        return false;
      }
      active = enabled;
      failure = undefined;
      if (!enabled) {
        return false;
      }
      try {
        const { replaceConfigFile, withConfigMutationExclusive } =
          await import("../../config/mutate.js");
        return await withConfigMutationExclusive(async (config) => {
          const sourceConfig = withMissingMemberRolePresets(config);
          if (sourceConfig === config) {
            return false;
          }
          await replaceConfigFile({
            sourceConfig,
            afterWrite: { mode: "auto" },
          });
          return true;
        });
      } catch (error) {
        failure = `Could not save Max ID member role presets: ${String(error)}. Fix the config write failure, then restart the Gateway or turn Max ID off and on.`;
        log.warn(`max-id: ${failure}`);
        return false;
      }
    },
  };
}
