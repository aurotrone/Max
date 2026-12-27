import { GATEWAY_LAUNCH_AGENT_LABEL, resolveGatewayLaunchAgentLabel } from "../daemon/constants.js";
import type { GatewayOwnerSupervisor } from "./gateway-owner-lease.types.js";
import { isGatewayExternallySupervised } from "./gateway-supervision.js";

const SUPERVISOR_HINTS = {
  launchd: ["MAX_LAUNCHD_LABEL"],
  systemd: ["MAX_SYSTEMD_UNIT", "INVOCATION_ID", "SYSTEMD_EXEC_PID", "JOURNAL_STREAM"],
  schtasks: ["MAX_WINDOWS_TASK_NAME"],
} as const;

export const SUPERVISOR_HINT_ENV_VARS = [
  "MAX_SUPERVISOR_MODE",
  "MAX_LAUNCHER_IPC",
  "LAUNCH_JOB_LABEL",
  "LAUNCH_JOB_NAME",
  "XPC_SERVICE_NAME",
  ...SUPERVISOR_HINTS.launchd,
  ...SUPERVISOR_HINTS.systemd,
  ...SUPERVISOR_HINTS.schtasks,
  "MAX_SERVICE_MARKER",
  "MAX_SERVICE_KIND",
] as const;

export type RespawnSupervisor = "launchd" | "systemd" | "schtasks";
type GatewayRespawnSupervisor = RespawnSupervisor | "external";

interface DetectRespawnSupervisorOptions {
  includeLinuxMaxGatewayServiceMarker?: boolean;
}

function hasAnyHint(env: NodeJS.ProcessEnv, keys: readonly string[]): boolean {
  return keys.some((key) => {
    const value = env[key];
    return typeof value === "string" && value.trim().length > 0;
  });
}

function hasMaxGatewayServiceMarker(env: NodeJS.ProcessEnv): boolean {
  return (
    env.MAX_SERVICE_MARKER?.trim() === "max" &&
    env.MAX_SERVICE_KIND?.trim() === "gateway"
  );
}

function isCurrentGatewayLaunchdJob(env: NodeJS.ProcessEnv): boolean {
  const expectedLabel = resolveGatewayLaunchAgentLabel(env.MAX_PROFILE);
  if (
    [env.LAUNCH_JOB_LABEL, env.LAUNCH_JOB_NAME].some((value) => value?.trim() === expectedLabel)
  ) {
    return true;
  }
  return env.XPC_SERVICE_NAME?.trim() === GATEWAY_LAUNCH_AGENT_LABEL;
}

export function detectRespawnSupervisor(
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform,
  options: DetectRespawnSupervisorOptions = {},
): RespawnSupervisor | null {
  if (platform === "darwin") {
    return hasAnyHint(env, SUPERVISOR_HINTS.launchd) || isCurrentGatewayLaunchdJob(env)
      ? "launchd"
      : null;
  }
  if (platform === "linux") {
    return hasAnyHint(env, SUPERVISOR_HINTS.systemd) ||
      (options.includeLinuxMaxGatewayServiceMarker === true &&
        hasMaxGatewayServiceMarker(env))
      ? "systemd"
      : null;
  }
  if (platform === "win32") {
    if (hasAnyHint(env, SUPERVISOR_HINTS.schtasks)) {
      return "schtasks";
    }
    return hasMaxGatewayServiceMarker(env) ? "schtasks" : null;
  }
  return null;
}

export function detectGatewayRespawnSupervisor(
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform,
  options: DetectRespawnSupervisorOptions = {},
): GatewayRespawnSupervisor | null {
  if (isGatewayExternallySupervised(env)) {
    return "external";
  }
  return detectRespawnSupervisor(env, platform, options);
}

export function detectGatewayRespawnSupervisorIdentity(): GatewayOwnerSupervisor | null {
  const env = process.env;
  const kind = detectGatewayRespawnSupervisor(env, process.platform, {
    includeLinuxMaxGatewayServiceMarker: true,
  });
  if (!kind) {
    return null;
  }
  const name =
    kind === "schtasks"
      ? env.MAX_WINDOWS_TASK_NAME
      : kind === "systemd"
        ? env.MAX_SYSTEMD_UNIT
        : kind === "launchd"
          ? (env.MAX_LAUNCHD_LABEL ??
            env.LAUNCH_JOB_LABEL ??
            env.LAUNCH_JOB_NAME ??
            env.XPC_SERVICE_NAME)
          : undefined;
  return { kind, name: name?.trim() || null };
}
