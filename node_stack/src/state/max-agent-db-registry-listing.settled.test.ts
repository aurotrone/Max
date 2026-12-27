import path from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { useAutoCleanupTempDirTracker } from "../../test/helpers/temp-dir.js";
import { runSqliteReadOperationSync as runRead } from "../infra/sqlite-schema-facts.js";
import { runSqliteDeferredTransactionSync } from "../infra/sqlite-transaction.js";
import {
  listMaxRegisteredAgentDatabasesAsync as listAgentDbs,
  prepareMaxAgentDatabaseRegistrySnapshotRead as prepareRegistryRead,
} from "./max-agent-db-registry-listing.js";
import {
  registerMaxAgentDatabase as registerAgentDb,
  unregisterMaxAgentDatabase as unregisterAgentDb,
} from "./max-agent-db-registry.js";
import { readRegisteredAgentDatabaseRows as readRegistryRows } from "./max-agent-db-registry.read.js";
import { readMaxStateReadOnlyLocation as readStateLocation } from "./max-state-db-read-connection.js";
import * as stateReads from "./max-state-db-readonly.js";
import {
  closeMaxStateDatabaseForTest,
  openMaxStateDatabase,
} from "./max-state-db.js";
import { MAX_STATE_SCHEMA_SQL } from "./max-state-schema.js";

const tempDirs = useAutoCleanupTempDirTracker(afterEach);
afterEach(() => {
  vi.restoreAllMocks();
  closeMaxStateDatabaseForTest();
});

function createRegistry(malformed = false) {
  const stateDir = tempDirs.make("max-registry-settled-");
  const options = {
    path: path.join(stateDir, "state", "max.sqlite"),
    env: { MAX_STATE_DIR: stateDir, MAX_TEST_FAST: "1" },
  };
  const database = openMaxStateDatabase(options);
  if (malformed) {
    database.db.exec("DROP TABLE agent_databases; CREATE VIEW agent_databases AS SELECT 1");
  }
  closeMaxStateDatabaseForTest();
  return options;
}

function registration(options: ReturnType<typeof createRegistry>, agentId: string) {
  return {
    agentId,
    env: options.env,
    path: path.join(
      options.env.MAX_STATE_DIR,
      "agents",
      agentId,
      "agent/max-agent.sqlite",
    ),
  };
}

it("reads an admitted registry without enumerating the canonical schema on cold import", async () => {
  vi.resetModules();
  const schemaContract = await import("../infra/sqlite-schema-contract.js");
  using split = vi.spyOn(String.prototype, "split");
  using tableNames = vi.spyOn(schemaContract, "getCanonicalSqliteTableNames");
  const schemaLineSplits = () =>
    split.mock.calls.filter(
      ([separator]: readonly unknown[], index) =>
        separator === "\n" && split.mock.contexts[index] === MAX_STATE_SCHEMA_SQL,
    ).length;
  const { readRegisteredAgentDatabaseRows } = await import("./max-agent-db-registry.read.js");
  const coldSplits = schemaLineSplits();
  const coldEnumerations = tableNames.mock.calls.length;

  const stateDatabase = await import("./max-state-db.js");
  const { getStateRuntimeSchemaAdmission } = await import("./max-state-db-admission.js");
  const { runSqliteReadOperationSync } = await import("../infra/sqlite-schema-facts.js");
  const stateDir = tempDirs.make("max-registry-cold-");
  const pathname = path.join(stateDir, "state", "max.sqlite");
  const options = { path: pathname, env: { MAX_STATE_DIR: stateDir } };
  try {
    stateDatabase.openMaxStateDatabase(options);
    stateDatabase.closeMaxStateDatabaseForTest();
    const { db } = stateDatabase.openMaxStateDatabase(options);
    db.exec(`INSERT INTO agent_databases (agent_id, path, schema_version, last_seen_at, size_bytes)
      VALUES ('worker', 'agent.sqlite', 1, 10, NULL)`);
    split.mockClear();
    tableNames.mockClear();
    const rows = runSqliteReadOperationSync(db, () => {
      expect(getStateRuntimeSchemaAdmission(db)).toEqual({ startupReady: true });
      return readRegisteredAgentDatabaseRows(db, pathname, false);
    });
    expect(rows).toMatchObject([{ agentId: "worker", schemaVersion: 1, lastSeenAt: 10 }]);
    expect(coldSplits + schemaLineSplits()).toBe(0);
    expect(coldEnumerations).toBe(0);
    expect(tableNames).not.toHaveBeenCalledWith(MAX_STATE_SCHEMA_SQL);
  } finally {
    stateDatabase.closeMaxStateDatabaseForTest();
  }
});

it("observes committed registration and removal", async () => {
  const options = createRegistry();
  const target = registration(options, "worker");
  const check = async (expected: unknown[]) => {
    expect(await listAgentDbs(options)).toMatchObject(expected);
  };
  await check([]);
  registerAgentDb(target);
  await check([{ agentId: target.agentId, path: target.path }]);
  unregisterAgentDb(target);
  await check([]);
});

it("discovers the published registry across overlapping creation and deletion", async () => {
  const options = createRegistry();
  const target = (agentId: string) => registration(options, agentId);
  registerAgentDb(target("main"));
  registerAgentDb(target("temporary-0"));
  const read = stateReads.executeExistingMaxStateRead;
  let publications = 0;
  vi.spyOn(stateReads, "executeExistingMaxStateRead").mockImplementation(async (...args) => {
    const reply = await read(...args);
    if (args[1].type === "agentDatabaseRegistry.read" && publications < 3) {
      registerAgentDb(target(`temporary-${publications + 1}`));
      unregisterAgentDb(target(`temporary-${publications}`));
      publications++;
    }
    return reply;
  });
  const snapshot = await prepareRegistryRead(options).read();
  expect(snapshot.result).toMatchObject({
    status: "available",
    entries: [{ agentId: "main" }, { agentId: "temporary-3" }],
  });
  expect(snapshot.assertCurrent).not.toThrow();
});

it("reuses registry admission across writes and unrelated pending migrations", () => {
  const options = createRegistry();
  const { db } = openMaxStateDatabase(options);
  const read = (artifactPreserving = false) =>
    runRead(db, () => readRegistryRows(db, options.path, artifactPreserving));
  const checkBoth = (expected: unknown[]) => {
    expect(read(true)).toEqual(expected);
    expect(read()).toEqual(expected);
  };
  checkBoth([]);
  db.exec(`INSERT INTO agent_databases (agent_id, path, schema_version, last_seen_at, size_bytes)
      VALUES ('worker', 'agents/worker/max-agent.sqlite', 1, 10, NULL)`);
  const expectedRows = [
    {
      agentId: "worker",
      path: path.join(options.env.MAX_STATE_DIR, "agents/worker/max-agent.sqlite"),
      schemaVersion: 1,
      lastSeenAt: 10,
      sizeBytes: null,
    },
  ];
  checkBoth(expectedRows);

  db.exec("ALTER TABLE session_watch_cursors DROP COLUMN provenance");
  expect(read(true)).toEqual(expectedRows);
  expect(read()).toEqual(expectedRows);
  db.exec(`DROP TABLE agent_databases;
      CREATE TABLE agent_databases (agent_id TEXT PRIMARY KEY, path TEXT, schema_version INTEGER,
        last_seen_at INTEGER, size_bytes INTEGER)`);
  expect(() => read(true)).toThrow("unsupported agent database registry schema");
  expect(() => read()).toThrow("unsupported agent database registry schema");
});

it.each([2, 8])("refuses a pending migration that changes the v%i registry", (version) => {
  const options = createRegistry();
  const { db } = openMaxStateDatabase(options);
  db.exec(`PRAGMA user_version = ${version};
    UPDATE schema_meta SET schema_version = ${version};
    DELETE FROM config_machine_state WHERE state_key = 'state.schema.contentVersion';`);
  expect(() => runRead(db, () => readRegistryRows(db, options.path, false))).toThrow(
    "legacy agent database registry schema",
  );
});

it("returns registry unavailability only after the fixed native read and worker settle", async () => {
  const options = createRegistry(true);
  const snapshot = await prepareRegistryRead(options).read();
  expect(snapshot.result).toEqual({ status: "unavailable" });
  expect(snapshot.assertCurrent).not.toThrow();
});

it("never certifies a query failure after the transaction owner could not roll it back", () => {
  const options = createRegistry();
  const queryFailure = new Error("query failed");
  const result = () =>
    readStateLocation(
      ({ db }) => {
        const exec = db.exec.bind(db);
        vi.spyOn(db, "exec").mockImplementation((sql) => {
          if (sql === "ROLLBACK") {
            throw new Error("rollback failed");
          }
          return exec(sql);
        });
        return runSqliteDeferredTransactionSync(db, () => {
          throw queryFailure;
        });
      },
      options.path,
      options.path,
    );
  expect(result).toThrow(queryFailure);
});
