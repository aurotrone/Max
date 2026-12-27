import { isRecord } from "@max/normalization-core/record-coerce";
import { listAgentIds } from "../agents/agent-roster.js";
import { resolveAgentConfig } from "../agents/agent-scope-config.js";
import { resolveAgentModelPrimaryValue } from "./model-input.js";
import type { MaxConfig } from "./types.max.js";
import { compareMaxVersions } from "./version.js";

const LAST_IMPLICIT_PRIMARY_RELEASE = "2026.11.6";

export function isImplicitPrimaryEraConfig(
  cfg: MaxConfig | undefined,
  unstampedVersion?: string | null,
): boolean {
  const touched = cfg?.meta?.lastTouchedVersion ?? unstampedVersion;
  return (
    touched === undefined ||
    (touched !== null &&
      (compareMaxVersions(touched, LAST_IMPLICIT_PRIMARY_RELEASE) ?? 1) <= 0)
  );
}

function hasAgentWithoutPrimary(cfg: MaxConfig): boolean {
  if (resolveAgentModelPrimaryValue(cfg.agents?.defaults?.model)) {
    return false;
  }
  return listAgentIds(cfg).some(
    (agentId) => !resolveAgentModelPrimaryValue(resolveAgentConfig(cfg, agentId)?.model),
  );
}

export function resolveConfigWriteTouchedVersion(
  cfg: MaxConfig,
  previousRaw: unknown,
  version: string,
): string | undefined {
  if (!isRecord(previousRaw) || !hasAgentWithoutPrimary(cfg)) {
    return version;
  }
  const meta = isRecord(previousRaw.meta) ? previousRaw.meta : undefined;
  const previous =
    typeof meta?.lastTouchedVersion === "string" ? meta.lastTouchedVersion : undefined;
  if (cfg.meta?.lastTouchedVersion === version && previous !== version) {
    return version;
  }
  const newerRelease = (compareMaxVersions(version, LAST_IMPLICIT_PRIMARY_RELEASE) ?? 1) > 0;
  if (!newerRelease || !isImplicitPrimaryEraConfig({ meta: { lastTouchedVersion: previous } })) {
    return version;
  }
  return previous;
}
