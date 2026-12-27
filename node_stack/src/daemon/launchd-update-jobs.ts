import path from "node:path";
import {
  parseStrictInteger,
  parseStrictPositiveInteger,
} from "@max/normalization-core/number-coercion";
import {
  GATEWAY_SERVICE_KIND,
  GATEWAY_SERVICE_MARKER,
  resolveGatewayLaunchAgentLabel,
} from "./constants.js";
import { isCurrentProcessLaunchdServiceLabel } from "./launchd-current-service.js";
import { execLaunchctl, formatLaunchctlResultDetail } from "./launchd-exec.js";
import { assertValidLaunchAgentLabel } from "./launchd-label.js";
import { readLaunchAgentProgramArgumentsFromFile } from "./launchd-plist.js";
import { resolveLaunchAgentGuiDomain } from "./launchd-runtime.js";
import { resolveLaunchAgentPlistPathForLabel } from "./launchd-service-files.js";

const MAX_UPDATE_LAUNCHD_LABEL_PREFIX = "ai.max.update.";
const MANUAL_UPDATE_LAUNCHD_LABEL_PATTERN = /^ai\.max\.manual-update\.\d+$/;
const MAX_PROFILE_UPDATE_LAUNCHD_LABEL_PATTERN =
  /^ai\.max\.[A-Za-z0-9._-]+\.update\.[A-Za-z0-9._-]+$/;
const MAX_DIRECT_CLI_NAMES = new Set(["max", "max.mjs"]);
const MAX_NODE_RUNTIME_NAMES = new Set(["bun", "bun.exe", "node", "node.exe"]);
export type StaleMaxUpdateLaunchdJob = {
  label: string;
  pid?: number;
  lastExitStatus?: number;
};

type MaxUpdateLaunchdLabelCandidate = {
  label: string;
  requiresMetadata: boolean;
};

function normalizeMaxUpdateLaunchdLabelCandidate(
  label: unknown,
): MaxUpdateLaunchdLabelCandidate | null {
  if (typeof label !== "string") {
    return null;
  }
  const trimmed = label.trim();
  if (
    trimmed.startsWith(MAX_UPDATE_LAUNCHD_LABEL_PREFIX) ||
    MANUAL_UPDATE_LAUNCHD_LABEL_PATTERN.test(trimmed)
  ) {
    return { label: trimmed, requiresMetadata: false };
  }
  return MAX_PROFILE_UPDATE_LAUNCHD_LABEL_PATTERN.test(trimmed)
    ? { label: trimmed, requiresMetadata: true }
    : null;
}

function isCurrentGatewayLaunchdLabel(label: string, env: NodeJS.ProcessEnv): boolean {
  const gatewayProfileLabel = resolveGatewayLaunchAgentLabel(env.MAX_PROFILE);
  if (label === gatewayProfileLabel) {
    return true;
  }
  if (
    env.MAX_SERVICE_MARKER?.trim() !== GATEWAY_SERVICE_MARKER ||
    env.MAX_SERVICE_KIND?.trim() !== GATEWAY_SERVICE_KIND
  ) {
    return false;
  }
  const configuredLabel = env.MAX_LAUNCHD_LABEL?.trim();
  return Boolean(configuredLabel && label === configuredLabel);
}

function resolveCurrentMaxUpdateLaunchdJobLabel(
  env: NodeJS.ProcessEnv = process.env,
): MaxUpdateLaunchdLabelCandidate | null {
  for (const label of [
    env.LAUNCH_JOB_LABEL,
    env.LAUNCH_JOB_NAME,
    env.XPC_SERVICE_NAME,
    env.MAX_LAUNCHD_LABEL,
  ]) {
    const candidate = normalizeMaxUpdateLaunchdLabelCandidate(label);
    if (candidate && !isCurrentGatewayLaunchdLabel(candidate.label, env)) {
      return candidate;
    }
  }
  return null;
}

function parseLaunchctlListMaxUpdateJobCandidates(
  output: string,
): Array<StaleMaxUpdateLaunchdJob & MaxUpdateLaunchdLabelCandidate> {
  const jobs: Array<StaleMaxUpdateLaunchdJob & MaxUpdateLaunchdLabelCandidate> = [];
  for (const rawLine of output.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      continue;
    }
    const parts = line.split(/\s+/);
    const [pidRaw, statusRaw, ...labelParts] = parts;
    const candidate = normalizeMaxUpdateLaunchdLabelCandidate(labelParts.join(" "));
    if (!candidate) {
      continue;
    }
    const pid = pidRaw === "-" ? undefined : parseStrictPositiveInteger(pidRaw ?? "");
    const lastExitStatus = parseStrictInteger(statusRaw ?? "");
    jobs.push({
      label: candidate.label,
      requiresMetadata: candidate.requiresMetadata,
      ...(pid !== undefined ? { pid } : {}),
      ...(lastExitStatus !== undefined ? { lastExitStatus } : {}),
    });
  }
  return jobs.toSorted((a, b) => a.label.localeCompare(b.label));
}

function hasMaxUpdateLaunchdMarker(env: Record<string, string | undefined> | undefined) {
  return env?.MAX_UPDATE_RUN_HANDOFF?.trim() === "1";
}

function isMaxUpdateProgramArguments(programArguments: string[] | undefined): boolean {
  if (!Array.isArray(programArguments) || programArguments.length === 0) {
    return false;
  }
  const updateIndex = programArguments.findIndex((arg) => arg.trim() === "update");
  if (updateIndex < 0 || !programArguments.slice(updateIndex + 1).includes("--yes")) {
    return false;
  }
  const executable = path.basename(programArguments[0] ?? "").toLowerCase();
  const updateCommand =
    updateIndex === 1
      ? MAX_DIRECT_CLI_NAMES.has(executable)
      : updateIndex === 2 &&
        MAX_NODE_RUNTIME_NAMES.has(executable) &&
        path.basename(programArguments[1] ?? "").toLowerCase() === "max.mjs";
  return updateCommand && !programArguments.some((arg) => arg.trim() === "gateway");
}

async function isLaunchdJobConfirmedMaxUpdater(params: {
  label: string;
  env: NodeJS.ProcessEnv;
}): Promise<boolean> {
  const plistPath = resolveLaunchAgentPlistPathForLabel(params.env, params.label);
  const command = await readLaunchAgentProgramArgumentsFromFile(plistPath);
  return (
    hasMaxUpdateLaunchdMarker(command?.environment) ||
    isMaxUpdateProgramArguments(command?.programArguments)
  );
}

export async function findStaleMaxUpdateLaunchdJobs(
  env: NodeJS.ProcessEnv = process.env,
): Promise<StaleMaxUpdateLaunchdJob[]> {
  if (process.platform !== "darwin") {
    return [];
  }
  const result = await execLaunchctl(["list"]);
  if (result.code !== 0) {
    throw new Error(
      `launchctl list failed (exit ${result.code}): ${formatLaunchctlResultDetail(result)}`,
    );
  }
  const jobs: StaleMaxUpdateLaunchdJob[] = [];
  for (const { requiresMetadata, ...job } of parseLaunchctlListMaxUpdateJobCandidates(
    result.stdout,
  )) {
    if (isCurrentGatewayLaunchdLabel(job.label, env)) {
      continue;
    }
    if (
      requiresMetadata &&
      !(await isLaunchdJobConfirmedMaxUpdater({ label: job.label, env }))
    ) {
      continue;
    }
    jobs.push(job);
  }
  return jobs;
}

export async function disableCurrentMaxUpdateLaunchdJob(
  env: NodeJS.ProcessEnv = process.env,
): Promise<boolean> {
  const candidate = resolveCurrentMaxUpdateLaunchdJobLabel(env);
  if (!candidate || process.platform !== "darwin") {
    return false;
  }
  const trustCurrentEnvMarker = isCurrentProcessLaunchdServiceLabel(candidate.label, env);
  if (
    candidate.requiresMetadata &&
    !(
      (trustCurrentEnvMarker && hasMaxUpdateLaunchdMarker(env)) ||
      (await isLaunchdJobConfirmedMaxUpdater({ label: candidate.label, env }))
    )
  ) {
    return false;
  }
  const serviceTarget = `${resolveLaunchAgentGuiDomain()}/${assertValidLaunchAgentLabel(candidate.label)}`;
  const result = await execLaunchctl(["disable", serviceTarget]);
  return result.code === 0;
}
