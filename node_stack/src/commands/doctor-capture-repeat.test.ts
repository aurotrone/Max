import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { useAutoCleanupTempDirTracker } from "../../test/helpers/temp-dir.js";
import { writeFixtureJson } from "../cli/cli-fixtures.test-support.js";
import { appendTranscriptEventsInTransaction } from "../config/sessions/session-accessor.sqlite-transcript-store.js";
import * as packageRoot from "../infra/max-root.js";
import * as integrityWorker from "../infra/sqlite-integrity-worker.js";
import { resolveUpdateCaptureRoot } from "../infra/update-capture-paths.js";
import { resolveManagedUpdateLeaseDatabasePath } from "../infra/update-managed-service-handoff-lease.js";
import {
  closeMaxAgentDatabasesAsync,
  openMaxAgentDatabase,
  runMaxAgentWriteTransaction,
} from "../state/max-agent-db.js";
import { closeMaxStateDatabaseAsync } from "../state/max-state-db.js";
import { ReadOnlySqliteTranscriptReader } from "./doctor-session-sqlite-transcript-readers.js";
import { doctorCommand } from "./doctor.js";

const dirs = useAutoCleanupTempDirTracker((cleanup) =>
  afterEach(async () => {
    await closeMaxStateDatabaseAsync();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    cleanup();
  }),
);

async function healthyDoctorInstall() {
  const root = await fs.realpath(dirs.make("doctor-capture-repeat-"));
  const state = path.join(root, "state");
  const temporary = path.join(root, "tmp");
  await fs.mkdir(state);
  await fs.mkdir(temporary);
  const config = path.join(state, "max.json");
  for (const [key, value] of Object.entries({
    HOME: root,
    USERPROFILE: root,
    MAX_HOME: root,
    MAX_STATE_DIR: state,
    MAX_CONFIG_PATH: config,
    TMPDIR: temporary,
    TMP: temporary,
    TEMP: temporary,
    XDG_CACHE_HOME: path.join(root, "cache"),
    MAX_PROFILE: undefined,
    MAX_AGENT_DIR: undefined,
    PI_CODING_AGENT_DIR: undefined,
    MAX_UPDATE_IN_PROGRESS: undefined,
    MAX_UPDATE_RUN_ID: undefined,
    MAX_GATEWAY_STARTUP_TRACE: undefined,
    MAX_DISABLE_BUNDLED_PLUGINS: "1",
    MAX_SERVICE_REPAIR_POLICY: "external",
  })) {
    vi.stubEnv(key, value);
  }
  expect(resolveManagedUpdateLeaseDatabasePath().startsWith(`${temporary}${path.sep}`)).toBe(true);
  vi.spyOn(packageRoot, "resolveMaxPackageRoot").mockResolvedValue(root);
  await writeFixtureJson(path.join(root, "package.json"), {
    name: "max",
    version: "2026.10.22",
  });
  await fs.mkdir(path.join(root, "workspace"));
  await writeFixtureJson(config, {
    gateway: { mode: "local", port: 1, auth: { mode: "token", token: "synthetic-doctor-token" } },
    agents: { defaults: { workspace: path.join(root, "workspace") } },
    memory: { search: { enabled: false, rememberAcrossConversations: false } },
    plugins: { enabled: false },
  });
  const runtime = { log: vi.fn(), error: vi.fn(), exit: vi.fn() };
  const repair = async () => {
    // `max doctor --fix` always requests a check (quick by default).
    await doctorCommand(runtime, {
      repair: true,
      nonInteractive: true,
      json: true,
      integrityCheck: "quick",
    });
    await closeMaxStateDatabaseAsync();
    expect(
      runtime.exit.mock.calls.every(([code]) => code === 0),
      runtime.log.mock.calls.flat().join("\n"),
    ).toBe(true);
  };
  return { state, config, repair };
}

it("reuses one original across repeated healthy Doctor repairs and keeps only the capture of a real change", async () => {
  const { state, config, repair } = await healthyDoctorInstall();
  await repair();
  await repair();
  const captureRoot = resolveUpdateCaptureRoot(state);
  await fs.rm(captureRoot, { recursive: true, force: true });
  const captures = async () =>
    (await fs.readdir(captureRoot)).filter((name) => name.startsWith("doctor-"));
  const databasePath = path.join(state, "state", "max.sqlite");
  const healthyDatabase = await fs.readFile(databasePath);
  for (let run = 1; run <= 2; run++) {
    await repair();
    expect.soft(await captures(), `healthy repair ${run}`).toHaveLength(1);
    expect
      .soft(
        (await fs.readFile(databasePath)).equals(healthyDatabase),
        `healthy repair ${run} leaves SQLite unchanged`,
      )
      .toBe(true);
  }
  const before = await captures();
  const cfg = JSON.parse(await fs.readFile(config, "utf8"));
  cfg.gateway.port = 2;
  await writeFixtureJson(config, cfg);
  await repair();
  const after = await captures();
  expect(after).toHaveLength(1);
  expect(after).not.toEqual(before);
}, 300_000);

it("reads a healthy agent database once per repair unless the startup trace asks for pending decisions", async () => {
  const { repair } = await healthyDoctorInstall();
  await repair();
  const options = { agentId: "main" };
  const agentDatabase = openMaxAgentDatabase(options).path;
  runMaxAgentWriteTransaction((writer) => {
    appendTranscriptEventsInTransaction(
      writer,
      { ...options, sessionId: "kept-session", sessionKey: "agent:main:kept-session" },
      [{ type: "session", version: 3, id: "kept-session", timestamp: "2026-04-25T00:00:00Z" }],
    );
  }, options);
  await closeMaxAgentDatabasesAsync();
  await closeMaxStateDatabaseAsync();
  await repair();
  await repair();
  const checks = vi.spyOn(integrityWorker, "assertSqliteIntegrityInWorker");
  const scans = vi.spyOn(ReadOnlySqliteTranscriptReader.prototype, "labelRepairSnapshot");
  const reads = () => [
    checks.mock.calls.filter(([pathname]) => pathname === agentDatabase).length,
    scans.mock.calls.length,
  ];
  await repair();
  expect(reads()).toEqual([1, 1]);
  checks.mockClear();
  scans.mockClear();
  vi.stubEnv("MAX_GATEWAY_STARTUP_TRACE", "1");
  const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  await repair();
  const traced = stderr.mock.calls.map(([chunk]) => String(chunk));
  expect(
    traced.some((line) =>
      /doctor\.pending\.config-flow\.agent-databases .* pending=none /u.test(line),
    ),
  ).toBe(true);
  expect(reads()).toEqual([2, 2]);
}, 300_000);
