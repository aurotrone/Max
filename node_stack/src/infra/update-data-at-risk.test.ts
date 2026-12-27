import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readAgentDatabaseCorruption } from "../state/agent-database-admission.js";
import * as registryListing from "../state/max-agent-db-registry-listing.js";
import {
  closeMaxAgentDatabasesForTest,
  openMaxAgentDatabase,
} from "../state/max-agent-db.js";
import { MAX_STATE_SCHEMA_VERSION } from "../state/max-state-db-contract.js";
import {
  closeMaxStateDatabaseForTest,
  openMaxStateDatabase,
} from "../state/max-state-db.js";
import { resolveMaxStateSqlitePath } from "../state/max-state-db.paths.js";
import {
  createMaxTestState,
  type MaxTestState,
} from "../test-utils/max-test-state.js";
import { requireNodeSqlite } from "./node-sqlite.js";
import { revokeSqliteDatabaseAdmissionsForPath } from "./sqlite-database-admission.js";
import * as snapshotSource from "./sqlite-snapshot-source.js";
import { verifyUpdateStateConsistency } from "./update-data-at-risk.js";
import { describeRecordedDataAtRisk } from "./update-run-data-at-risk.js";
import { createUpdateRun, getUpdateRun, recordUpdateRunStep } from "./update-run-ledger.js";
import { updateRunStepsFromResultStep } from "./update-run-step.js";

let state: MaxTestState;
beforeEach(async () => {
  state = await createMaxTestState({ label: "update-data-at-risk" });
});
afterEach(async () => {
  vi.restoreAllMocks();
  closeMaxAgentDatabasesForTest();
  closeMaxStateDatabaseForTest();
  await state.cleanup();
});

const verify = () =>
  verifyUpdateStateConsistency({ env: process.env, formatCommand: (command) => command });

function setStateUserVersion(version: number) {
  closeMaxStateDatabaseForTest();
  const { DatabaseSync } = requireNodeSqlite();
  const databasePath = resolveMaxStateSqlitePath(process.env);
  revokeSqliteDatabaseAdmissionsForPath(databasePath);
  const database = new DatabaseSync(databasePath);
  try {
    database.exec(`PRAGMA user_version = ${version}`);
  } finally {
    database.close();
  }
}

it("reads current state in place beside an open write transaction", async () => {
  openMaxStateDatabase();
  const copies = vi.spyOn(snapshotSource, "prepareSqliteReadOnlyLocation");
  const { DatabaseSync } = requireNodeSqlite();
  const writer = new DatabaseSync(resolveMaxStateSqlitePath(process.env));
  try {
    writer.exec("BEGIN IMMEDIATE");

    await expect(verify()).resolves.toMatchObject({ status: "consistent" });
  } finally {
    writer.exec("ROLLBACK");
    writer.close();
  }
  expect(copies).not.toHaveBeenCalled();
});

it("refuses state written at a newer schema than this build supports", async () => {
  openMaxStateDatabase();
  setStateUserVersion(MAX_STATE_SCHEMA_VERSION + 1);

  const verdict = await verify();

  expect(verdict).toMatchObject({ status: "inconsistent" });
  expect(verdict.detail).toContain(`schema ${MAX_STATE_SCHEMA_VERSION + 1}`);
  expect(verdict.status !== "consistent" && verdict.nextAction).toContain("`max update`");
});

it("refuses state whose migration to this build did not finish", async () => {
  openMaxStateDatabase();
  setStateUserVersion(MAX_STATE_SCHEMA_VERSION - 1);

  const verdict = await verify();

  expect(verdict).toMatchObject({ status: "inconsistent" });
  expect(verdict.status !== "consistent" && verdict.nextAction).toContain(
    "`max doctor --fix`",
  );
  expect(verdict.detail).toContain("migration did not finish");
});

it("refuses while an interrupted state restore is still on disk", async () => {
  openMaxStateDatabase();
  closeMaxStateDatabaseForTest();
  const directory = path.dirname(resolveMaxStateSqlitePath(process.env));
  await fs.mkdir(path.join(directory, ".max-restore-interrupted"));

  const verdict = await verify();

  expect(verdict).toMatchObject({ status: "inconsistent" });
  expect(verdict.detail).toContain("Interrupted shared-database publication");
  expect(verdict.status !== "consistent" && verdict.nextAction).toContain(
    "repair-and-recovery#interrupted-state-restore",
  );
});

it("resolves a mark that records live Doctor writers only after Doctor held the state", async () => {
  openMaxStateDatabase();
  const check = (writersExcluded?: true) =>
    verifyUpdateStateConsistency({
      env: process.env,
      formatCommand: (command) => command,
      marks: [{ runId: "run-1", mark: "active-mutation" }],
      ...(writersExcluded ? { writersExcluded } : {}),
    });

  await expect(check()).resolves.toMatchObject({ status: "unverifiable", finishable: true });
  await expect(check(true)).resolves.toMatchObject({ status: "consistent" });
});

it.each(["shared", "agent"] as const)(
  "refuses when the marked update's database rollback left a migrated %s database behind",
  async (store) => {
    openMaxStateDatabase();
    const storePath =
      store === "shared"
        ? resolveMaxStateSqlitePath(process.env)
        : openMaxAgentDatabase({
            agentId: "external",
            path: state.path("external-store", "max-agent.sqlite"),
          }).path;
    closeMaxAgentDatabasesForTest();
    const leftover = `${storePath}.migrated-run-1`;
    const directory = path.dirname(leftover);
    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(leftover, "migrated state");

    const marked = (runId: string, extra: { databaseRestored?: true } = {}) =>
      verifyUpdateStateConsistency({
        env: process.env,
        formatCommand: (command) => command,
        marks: [
          { runId: "run-0", mark: "active-mutation" },
          { runId, mark: "rollback-state-unverified", ...extra },
        ],
      });

    await expect(marked("run-1")).resolves.toMatchObject({
      status: "inconsistent",
      detail: expect.stringContaining(leftover),
    });
    for (const verdict of [
      await marked("run-2"),
      await marked("run-1", { databaseRestored: true }),
    ]) {
      expect(verdict).toMatchObject({ status: "unverifiable", finishable: true });
    }
  },
);

it.each([
  { registry: "unreadable", leftover: true },
  { registry: "unreadable", leftover: false },
  { registry: "readable", leftover: true },
  { registry: "readable", leftover: false },
] as const)(
  "keeps an unfinished migration and agent leftovers both in view (registry $registry, leftover $leftover)",
  async ({ registry, leftover }) => {
    const agentPath = openMaxAgentDatabase({
      agentId: "external",
      path: state.path("external-store", "max-agent.sqlite"),
    }).path;
    closeMaxAgentDatabasesForTest();
    setStateUserVersion(MAX_STATE_SCHEMA_VERSION - 1);
    if (leftover) {
      await fs.writeFile(`${agentPath}.migrated-run-1`, "migrated state");
    }
    if (registry === "unreadable") {
      vi.spyOn(registryListing, "readRegisteredAgentDatabases").mockImplementation(() => {
        throw new Error("registry locked");
      });
    }

    const verdict = await verifyUpdateStateConsistency({
      env: process.env,
      formatCommand: (command) => command,
      marks: [{ runId: "run-1", mark: "rollback-state-unverified" }],
    });

    if (registry === "unreadable") {
      expect(verdict).toMatchObject({ status: "unverifiable", leftoversUnchecked: true });
      expect(verdict).not.toHaveProperty("finishable");
      expect(verdict.detail).toContain("rollback leftovers beside agent databases are unchecked");
      expect(verdict.detail).toContain("migration did not finish");
    } else if (leftover) {
      expect(verdict).toMatchObject({ status: "inconsistent" });
      expect(verdict.detail).toContain(`${agentPath}.migrated-run-1`);
    } else {
      expect(verdict).toMatchObject({ status: "inconsistent", finishable: true });
    }
  },
);

it("reports an agent rollback leftover even when that agent database cannot be read", async () => {
  openMaxStateDatabase();
  const agentPath = openMaxAgentDatabase({
    agentId: "external",
    path: state.path("external-store", "max-agent.sqlite"),
  }).path;
  closeMaxAgentDatabasesForTest();
  await fs.writeFile(agentPath, "not a sqlite database".repeat(256));
  await fs.writeFile(`${agentPath}.migrated-run-1`, "migrated state");

  const verdict = await verifyUpdateStateConsistency({
    env: process.env,
    formatCommand: (command) => command,
    marks: [{ runId: "run-1", mark: "rollback-state-unverified" }],
  });

  expect(verdict).toMatchObject({
    status: "inconsistent",
    detail: expect.stringContaining(`${agentPath}.migrated-run-1`),
  });
});

it.skipIf(process.platform === "win32" || process.getuid?.() === 0)(
  "treats a rollback leftover path it cannot inspect as unchecked, not absent",
  async () => {
    openMaxStateDatabase();
    const agentPath = openMaxAgentDatabase({
      agentId: "external",
      path: state.path("external-store", "max-agent.sqlite"),
    }).path;
    closeMaxAgentDatabasesForTest();
    await fs.chmod(path.dirname(agentPath), 0o000);
    try {
      const verdict = await verifyUpdateStateConsistency({
        env: process.env,
        formatCommand: (command) => command,
        marks: [{ runId: "run-1", mark: "rollback-state-unverified" }],
      });

      expect(verdict).toMatchObject({ status: "unverifiable", leftoversUnchecked: true });
      expect(verdict.detail).toContain(`${agentPath}.migrated-run-1 could not be inspected`);
    } finally {
      await fs.chmod(path.dirname(agentPath), 0o700);
    }
  },
);

it("does not defer an unfinished migration while another database cannot be read", async () => {
  const agentPath = openMaxAgentDatabase({
    agentId: "external",
    path: state.path("external-store", "max-agent.sqlite"),
  }).path;
  closeMaxAgentDatabasesForTest();
  openMaxStateDatabase();
  setStateUserVersion(MAX_STATE_SCHEMA_VERSION - 1);
  await fs.writeFile(agentPath, "not a sqlite database".repeat(256));

  const verdict = await verify();

  expect(verdict).toMatchObject({ status: "unverifiable" });
  expect(verdict).not.toHaveProperty("finishable");
  expect(verdict.detail).toContain("could not be read");
  expect(verdict.detail).toContain("migration did not finish");
});

it("reports a corrupt agent store as unverifiable without recording a Gateway refusal", async () => {
  openMaxStateDatabase();
  const agentPath = openMaxAgentDatabase({ agentId: "beta" }).path;
  closeMaxAgentDatabasesForTest();
  await fs.writeFile(agentPath, "not a sqlite database".repeat(256));

  const verdict = await verify();

  expect(verdict).toMatchObject({ status: "unverifiable" });
  expect(verdict.detail).toContain("could not be read");
  expect(readAgentDatabaseCorruption(agentPath)).toBeUndefined();
});

it("keeps a completed rollback's retained files out of the check after compaction", async () => {
  openMaxStateDatabase();
  const run = createUpdateRun({ trigger: "cli" });
  for (const step of updateRunStepsFromResultStep({
    name: "database rollback",
    exitCode: 0,
    diagnostics: ["Restored pre-migration databases from /backup."],
  })) {
    recordUpdateRunStep(run.runId, step);
  }
  for (let index = 0; index < 140; index += 1) {
    recordUpdateRunStep(run.runId, { step: `later-${index}`, status: "completed" });
  }
  const compacted = getUpdateRun(run.runId)!;
  expect(compacted.steps.some(({ step }) => step === "database rollback")).toBe(false);
  await fs.writeFile(
    `${resolveMaxStateSqlitePath(process.env)}.migrated-${run.runId}`,
    "kept for manual recovery",
  );

  const verdict = await verifyUpdateStateConsistency({
    env: process.env,
    formatCommand: (command) => command,
    marks: [describeRecordedDataAtRisk(compacted, "rollback-state-unverified")],
  });

  expect(verdict).toMatchObject({ status: "consistent" });
});

it.skipIf(process.platform === "win32" || process.getuid?.() === 0)(
  "reports an unlistable state directory as unverifiable, not as an interrupted restore",
  async () => {
    openMaxStateDatabase();
    closeMaxStateDatabaseForTest();
    const directory = path.dirname(resolveMaxStateSqlitePath(process.env));
    await fs.chmod(directory, 0o300);
    try {
      const verdict = await verify();

      expect(verdict).toMatchObject({ status: "unverifiable" });
      expect(verdict.detail).not.toContain("restore did not finish");
    } finally {
      await fs.chmod(directory, 0o700);
    }
  },
);

it("reports unreadable state as unverifiable instead of consistent", async () => {
  const databasePath = resolveMaxStateSqlitePath(process.env);
  await fs.mkdir(path.dirname(databasePath), { recursive: true });
  await fs.writeFile(databasePath, "not a sqlite database".repeat(256));

  const verdict = await verify();

  expect(verdict).toMatchObject({ status: "unverifiable" });
  expect(verdict.status !== "consistent" && verdict.nextAction).toContain(
    "`max update repair`",
  );
});
