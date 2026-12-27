import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restoreTimersAndEnvs } from "../test-utils/mock-cleanup.js";
import { withTempDir } from "../test-utils/temp-dir.js";
import {
  isLegacyRollingLogFilePath,
  isSameRollingLogFileFamily,
  resolveConfiguredLogFilePath,
  resolveRollingLogFilePathForDate,
} from "./log-file-path.js";

const date = new Date(2026, 6, 22, 12, 0, 0);

describe("resolveConfiguredLogFilePath", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(date);
  });
  afterEach(restoreTimersAndEnvs);

  const resolveForProfile = (profile?: string) => {
    vi.stubEnv("MAX_PROFILE", profile);
    return resolveConfiguredLogFilePath();
  };

  it.each([
    [undefined, "max"],
    ["Default", "max"],
    ["dev", "max-dev"],
    ["QA_Profile", "max--1q-1a-0-1profile"],
  ])("uses the %s profile filename", async (profile, prefix) => {
    expect(path.basename(await resolveForProfile(profile))).toBe(`${prefix}-2026-07-22.log`);
  });

  it.each([
    ["qa-profile", "max-qa--profile-2026-07-22.log"],
    ["-1q-1a-0-1profile", undefined],
  ])("keeps QA_Profile distinct from %s", async (profile, expected) => {
    const other = await resolveForProfile(profile);
    expect(await resolveForProfile("QA_Profile")).not.toBe(other);
    if (expected) {
      expect(path.basename(other)).toBe(expected);
    }
  });

  it("bounds direct environment profiles that exceed the CLI length contract", async () => {
    const first = await resolveForProfile("A".repeat(80));
    const second = await resolveForProfile("B".repeat(80));

    expect(path.basename(first)).toMatch(/^max--3[a-f0-9]{64}-2026-07-22\.log$/u);
    expect(path.basename(first).length).toBeLessThanOrEqual(255);
    expect(first).not.toBe(second);
  });

  it("preserves an explicit logging.file override", async () => {
    vi.stubEnv("MAX_PROFILE", "dev");
    expect(
      await resolveConfiguredLogFilePath({ logging: { file: "/var/log/max/custom.log" } }),
    ).toBe("/var/log/max/custom.log");
  });

  it("isolates default logs with the state directory even without a named profile", async () => {
    await withTempDir("max-log-isolation-", async (root) => {
      vi.stubEnv("MAX_PROFILE", undefined);
      const files: string[] = [];
      for (const name of ["production", "test-harness"]) {
        const stateDir = path.join(root, name);
        vi.stubEnv("MAX_STATE_DIR", stateDir);
        const file = await resolveConfiguredLogFilePath();
        expect(file.startsWith(`${stateDir}${path.sep}`)).toBe(true);
        expect(await resolveConfiguredLogFilePath()).toBe(file);
        files.push(file);
      }
      expect(files[0]).not.toBe(files[1]);
    });
  });
});

it.each([
  ["max-dev-2026-07-22.log", "max-dev-2026-07-23.log"],
  ["max-YYYY-MM-DD.log", "max-2026-07-23.log"],
])("advances %s while preserving its family", (before, after) => {
  expect(
    resolveRollingLogFilePathForDate(`/tmp/max/${before}`, new Date(2026, 6, 23, 12)),
  ).toBe(`/tmp/max/${after}`);
});

it("keeps default and named profile fallback families separate", () => {
  expect(
    isSameRollingLogFileFamily("max-dev-2026-07-22.log", "max-dev-2026-07-21.log"),
  ).toBe(true);
  expect(isSameRollingLogFileFamily("max-dev-2026-07-22.log", "max-2026-07-22.log")).toBe(
    false,
  );
});

it("keeps legacy explicit dated paths rolling without broadening the override contract", () => {
  expect(isLegacyRollingLogFilePath("max-2026-07-22.log")).toBe(true);
  expect(isLegacyRollingLogFilePath("max-YYYY-MM-DD.log")).toBe(true);
  expect(isLegacyRollingLogFilePath("max-dev-2026-07-22.log")).toBe(false);
  expect(isLegacyRollingLogFilePath("max-configured.log")).toBe(false);
});
