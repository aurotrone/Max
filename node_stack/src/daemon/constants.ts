import { normalizeLowercaseStringOrEmpty } from "@max/normalization-core/string-coerce";

export const GATEWAY_LAUNCH_AGENT_LABEL = "ai.max.gateway";
const GATEWAY_SYSTEMD_SERVICE_NAME = "max-gateway";
const GATEWAY_WINDOWS_TASK_NAME = "Max Gateway";
export const GATEWAY_SERVICE_MARKER = "max";
export const GATEWAY_SERVICE_KIND = "gateway";
export const GATEWAY_SERVICE_RUNTIME_PID_ENV = "MAX_GATEWAY_SERVICE_PID";
export const GATEWAY_SERVICE_SELECTOR_ENV_KEYS = [
  "MAX_STATE_DIR",
  "MAX_CONFIG_PATH",
  "MAX_PROFILE",
  "MAX_GATEWAY_PORT",
  "MAX_LAUNCHD_LABEL",
  "MAX_SYSTEMD_UNIT",
  "MAX_WINDOWS_TASK_NAME",
] as const;

export function isGatewayServiceEnv(env: Record<string, string | undefined>): boolean {
  if (env.MAX_SERVICE_MARKER?.trim() !== GATEWAY_SERVICE_MARKER) {
    return false;
  }
  const serviceKind = env.MAX_SERVICE_KIND?.trim();
  return !serviceKind || serviceKind === GATEWAY_SERVICE_KIND;
}

const NODE_LAUNCH_AGENT_LABEL = "ai.max.node";
const NODE_SYSTEMD_SERVICE_NAME = "max-node";
const NODE_WINDOWS_TASK_NAME = "Max Node";
const NODE_SERVICE_MARKER = "max";
export const NODE_SERVICE_KIND = "node";
export const NODE_SERVICE_DESCRIPTION = "Max Node Host";
const NODE_WINDOWS_TASK_SCRIPT_NAME = "node.cmd";
export const LEGACY_GATEWAY_SYSTEMD_SERVICE_NAMES: string[] = ["max-gateway"];

function normalizeGatewayProfile(profile?: string): string | null {
  const trimmed = profile?.trim();
  return trimmed && normalizeLowercaseStringOrEmpty(trimmed) !== "default" ? trimmed : null;
}

export function resolveGatewayProfileSuffix(profile?: string): string {
  const normalized = normalizeGatewayProfile(profile);
  return normalized ? `-${normalized}` : "";
}

export function resolveGatewayLaunchAgentLabel(profile?: string): string {
  const normalized = normalizeGatewayProfile(profile);
  return normalized ? `ai.max.${normalized}` : GATEWAY_LAUNCH_AGENT_LABEL;
}

export function resolveGatewaySystemdServiceName(profile?: string): string {
  return `${GATEWAY_SYSTEMD_SERVICE_NAME}${resolveGatewayProfileSuffix(profile)}`;
}

export function resolveGatewaySystemdServiceNameCandidates(profile?: string): string[] {
  const canonical = resolveGatewaySystemdServiceName(profile);
  const suffix = resolveGatewayProfileSuffix(profile);
  if (!suffix) {
    return [canonical, "max"];
  }
  const legacy = `max${suffix}`;
  return legacy === NODE_SYSTEMD_SERVICE_NAME ||
    legacy === GATEWAY_SYSTEMD_SERVICE_NAME ||
    legacy.startsWith(`${GATEWAY_SYSTEMD_SERVICE_NAME}-`)
    ? [canonical]
    : [canonical, legacy];
}

export function resolveLegacyGatewayProfileUnit(profile?: string): string | undefined {
  const legacy =
    normalizeGatewayProfile(profile) && resolveGatewaySystemdServiceNameCandidates(profile)[1];
  return legacy && !legacy.startsWith(`${NODE_SYSTEMD_SERVICE_NAME}-`)
    ? `${legacy}.service`
    : undefined;
}

export function resolveGatewayWindowsTaskName(profile?: string): string {
  const normalized = normalizeGatewayProfile(profile);
  return normalized ? `${GATEWAY_WINDOWS_TASK_NAME} (${normalized})` : GATEWAY_WINDOWS_TASK_NAME;
}

export function normalizeWindowsTaskIdentity(value: string): string {
  return value.replace(/^\\+/, "").toLowerCase();
}

type GatewayNativeServiceIdentityConflict = {
  envKey: "MAX_LAUNCHD_LABEL" | "MAX_SYSTEMD_UNIT" | "MAX_WINDOWS_TASK_NAME";
  expected: string;
};

export function resolveGatewayNativeServiceIdentityConflict(
  env: Record<string, string | undefined>,
  platform: NodeJS.Platform = process.platform,
): GatewayNativeServiceIdentityConflict | null {
  const profile = normalizeGatewayProfile(env.MAX_PROFILE);
  if (!profile) {
    return null;
  }

  if (platform === "darwin") {
    const envKey = "MAX_LAUNCHD_LABEL";
    const actual = env[envKey]?.trim();
    const expected = resolveGatewayLaunchAgentLabel(profile);
    return actual && actual !== expected ? { envKey, expected } : null;
  }
  if (platform === "linux") {
    const envKey = "MAX_SYSTEMD_UNIT";
    const actual = env[envKey]?.trim();
    const normalizedActual = actual?.endsWith(".service") ? actual : actual && `${actual}.service`;
    const expected = `${resolveGatewaySystemdServiceName(profile)}.service`;
    return normalizedActual && normalizedActual !== expected ? { envKey, expected } : null;
  }
  if (platform === "win32") {
    const envKey = "MAX_WINDOWS_TASK_NAME";
    const actual = env[envKey]?.trim();
    const expected = resolveGatewayWindowsTaskName(profile);
    return actual && normalizeWindowsTaskIdentity(actual) !== normalizeWindowsTaskIdentity(expected)
      ? { envKey, expected }
      : null;
  }
  return null;
}

function formatGatewayServiceDescription(profile?: string): string {
  const normalized = normalizeGatewayProfile(profile);
  return normalized ? `Max Gateway (profile: ${normalized})` : "Max Gateway";
}

export function resolveGatewayServiceDescription(params: {
  env: Record<string, string | undefined>;
  description?: string;
}): string {
  return params.description ?? formatGatewayServiceDescription(params.env.MAX_PROFILE);
}

export function resolveNodeLaunchAgentLabel(profile?: string): string {
  const normalized = normalizeGatewayProfile(profile);
  return normalized ? `${NODE_LAUNCH_AGENT_LABEL}.${normalized}` : NODE_LAUNCH_AGENT_LABEL;
}

export function isNodeLaunchAgentLabel(label: string): boolean {
  return label === NODE_LAUNCH_AGENT_LABEL || label.startsWith(`${NODE_LAUNCH_AGENT_LABEL}.`);
}

export const DURABLE_PROCESS_LAUNCHD_LABEL_PREFIX = "ai.max.durable-proc.";

export function resolveNodeSystemdServiceName(profile?: string): string {
  return `${NODE_SYSTEMD_SERVICE_NAME}${resolveGatewayProfileSuffix(profile)}`;
}

export function resolveNodeWindowsTaskName(profile?: string): string {
  const normalized = normalizeGatewayProfile(profile);
  return normalized ? `${NODE_WINDOWS_TASK_NAME} (${normalized})` : NODE_WINDOWS_TASK_NAME;
}

export function resolveNodeServiceIdentityEnvironment(
  env: Record<string, string | undefined> = {},
): Record<string, string | undefined> {
  const profile = env.MAX_PROFILE;
  return {
    MAX_PROFILE: profile,
    MAX_LAUNCHD_LABEL: resolveNodeLaunchAgentLabel(profile),
    MAX_SYSTEMD_UNIT: resolveNodeSystemdServiceName(profile),
    MAX_WINDOWS_TASK_NAME: resolveNodeWindowsTaskName(profile),
    MAX_WINDOWS_TASK_HIDDEN_LAUNCHER: "1",
    MAX_TASK_SCRIPT_NAME: NODE_WINDOWS_TASK_SCRIPT_NAME,
    MAX_LOG_PREFIX: `node${resolveGatewayProfileSuffix(profile)}`,
    MAX_SERVICE_MARKER: NODE_SERVICE_MARKER,
    MAX_SERVICE_KIND: NODE_SERVICE_KIND,
  };
}
