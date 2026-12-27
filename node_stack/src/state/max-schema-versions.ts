import { isRecord } from "@max/normalization-core/record-coerce";

export const AGENT_ACTIVE_EVENT_FACTS_SCHEMA_VERSION = 41;
export const AGENT_TOOL_USAGE_SCHEMA_VERSION = 42;
export const AGENT_PENDING_INPUT_ENDINGS_SCHEMA_VERSION = 43;
export const AGENT_MEMBER_ACCESS_SCHEMA_VERSION = 44;
export const AGENT_ARCHIVE_UNDO_SCHEMA_VERSION = 45;
export const AGENT_TRANSCRIPT_SEARCH_OVERFLOW_SCHEMA_VERSION = 46;
export const AGENT_SEARCH_CASE_SCHEMA_VERSION = 47;
export const AGENT_TRAJECTORY_ARCHIVE_SCHEMA_VERSION = 48;

export const MAX_AGENT_SCHEMA_VERSION = 48;

export const AGENT_STRICT_READER_FLOOR = 43;
const AGENT_SCHEMA_READER_FLOOR = 45;

export function agentReaderFloor(
  previous: { version: number; minReader?: number } | undefined,
  targetVersion: number,
): number {
  const existing =
    previous && previous.version >= AGENT_PENDING_INPUT_ENDINGS_SCHEMA_VERSION
      ? (previous.minReader ?? previous.version)
      : AGENT_SCHEMA_READER_FLOOR;
  return Math.min(targetVersion, Math.max(existing, AGENT_STRICT_READER_FLOOR));
}

export const MAX_STATE_SCHEMA_VERSION = 42;

export type MaxSchemaVersions = {
  state: number;
  agent: number;
};

export function parseMaxSchemaVersions(value: unknown): MaxSchemaVersions | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const { state, agent } = value;
  if (
    typeof state !== "number" ||
    !Number.isInteger(state) ||
    state < 0 ||
    typeof agent !== "number" ||
    !Number.isInteger(agent) ||
    agent < 0
  ) {
    return undefined;
  }
  return { state, agent };
}

export function parsePackageMaxSchemaVersions(
  packageJson: unknown,
): MaxSchemaVersions | undefined {
  if (!isRecord(packageJson)) {
    return undefined;
  }
  const max = packageJson.max;
  if (max !== undefined) {
    if (!isRecord(max)) {
      return undefined;
    }
    const schemaVersions = max.schemaVersions;
    if (schemaVersions !== undefined) {
      return parseMaxSchemaVersions(schemaVersions);
    }
  }
  if (packageJson.name !== "max" || typeof packageJson.version !== "string") {
    return undefined;
  }
  const legacy = /^2026\.([1-7])\.([1-9]\d*)$/.exec(packageJson.version);
  if (
    !legacy ||
    !Number.isSafeInteger(Number(legacy[2])) ||
    (legacy[1] === "7" && legacy[2] !== "1")
  ) {
    return undefined;
  }
  return { state: 1, agent: 1 };
}
