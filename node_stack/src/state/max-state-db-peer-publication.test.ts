import { spawn } from "node:child_process";
import { once } from "node:events";
import { DatabaseSync } from "node:sqlite";
import { afterEach, expect, it } from "vitest";
import { useAutoCleanupTempDirTracker } from "../../test/helpers/temp-dir.js";
import { openNodeSqliteDatabase } from "../infra/node-sqlite.js";
import { createUpdateRun } from "../infra/update-run-ledger.js";
import { requireNativeSqliteDatabase } from "../test-utils/native-sqlite.js";
import { getStateSchemaVersionAdmission } from "./max-state-db-admission.js";
import { MAX_STATE_SCHEMA_VERSION } from "./max-state-db-contract.js";
import { assertCurrentStateRuntimeSchema } from "./max-state-db-fast-path.js";
import {
  admitStateSchemaFacts,
  assertSupportedStateSchemaVersion,
} from "./max-state-db-schema-version.js";
import { closeMaxStateDatabaseAsync, openMaxStateDatabase } from "./max-state-db.js";
import { withLeaseWriteTransaction } from "./max-state-lease-storage.js";

const tempDirs = useAutoCleanupTempDirTracker((cleanup) =>
  afterEach(async () => {
    await closeMaxStateDatabaseAsync();
    cleanup();
  }),
);

async function openDeferredState(options: { env: NodeJS.ProcessEnv }) {
  const { db } = openMaxStateDatabase(options);
  const run = createUpdateRun({ trigger: "cli", before: { version: "2026.9.2" } }, options);
  db.prepare(
    "INSERT INTO config_machine_state (state_key, value_json, updated_at_ms) VALUES (?, ?, ?)",
  ).run("state.schema.contentVersion", String(MAX_STATE_SCHEMA_VERSION), Date.now());
  db.exec(`PRAGMA user_version = 15;
    UPDATE schema_meta SET schema_version = 15 WHERE meta_key = 'primary';`);
  await closeMaxStateDatabaseAsync();
  return { run, opened: openMaxStateDatabase(options) };
}

it("adopts a peer process publication on a retained connection", async () => {
  const options = { env: { MAX_STATE_DIR: tempDirs.make("state-peer-publication-") } };
  const { run, opened } = await openDeferredState(options);
  const retained = requireNativeSqliteDatabase(opened.db);
  expect(getStateSchemaVersionAdmission(opened.db)?.userVersion).toBe(15);
  const finishedAtMs = Date.now() - 10 * 60_000;
  opened.db
    .prepare(
      "UPDATE update_runs SET status = 'succeeded', phase = 'finished', finished_at_ms = ?, updated_at_ms = ? WHERE run_id = ?",
    )
    .run(finishedAtMs, finishedAtMs, run.runId);

  const peer = new DatabaseSync(opened.path);
  try {
    peer.exec(`PRAGMA user_version = ${MAX_STATE_SCHEMA_VERSION};
      UPDATE schema_meta SET schema_version = ${MAX_STATE_SCHEMA_VERSION} WHERE meta_key = 'primary';`);
  } finally {
    peer.close();
  }

  expect(() => assertCurrentStateRuntimeSchema(retained, opened.path)).not.toThrow();

  const reader = openNodeSqliteDatabase(opened.path, { readOnly: true });
  try {
    admitStateSchemaFacts(reader, opened.path);
    expect(assertSupportedStateSchemaVersion(reader, opened.path)).toBe(
      MAX_STATE_SCHEMA_VERSION,
    );
    assertCurrentStateRuntimeSchema(reader, opened.path);
  } finally {
    reader.close();
  }

  const borrowed = openMaxStateDatabase(options);
  const borrowedDatabase = requireNativeSqliteDatabase(borrowed.db);
  expect(borrowed).toBe(opened);
  expect(getStateSchemaVersionAdmission(borrowed.db)).toEqual({
    userVersion: MAX_STATE_SCHEMA_VERSION,
    contentVersion: MAX_STATE_SCHEMA_VERSION,
  });
  expect(() => assertCurrentStateRuntimeSchema(borrowedDatabase, opened.path)).not.toThrow();
});

it("admits a peer process publication for existing-schema writes", async () => {
  const options = { env: { MAX_STATE_DIR: tempDirs.make("state-peer-existing-write-") } };
  const { opened } = await openDeferredState(options);
  const peer = spawn(
    process.execPath,
    [
      "-e",
      `const {DatabaseSync}=require("node:sqlite");
       const db=new DatabaseSync(process.argv[1]);
       db.exec("BEGIN IMMEDIATE; PRAGMA user_version = ${MAX_STATE_SCHEMA_VERSION}; UPDATE schema_meta SET schema_version = ${MAX_STATE_SCHEMA_VERSION} WHERE meta_key = 'primary';");
       process.stdout.write("locked\\n");
       setTimeout(() => { db.exec("COMMIT"); db.close(); }, 500);`,
      opened.path,
    ],
    { stdio: ["ignore", "pipe", "inherit"] },
  );
  await once(peer.stdout, "data");
  const write = withLeaseWriteTransaction(
    { scope: "shared", options, schemaPolicy: "existing" },
    "peer-publication lease write",
    () => true,
    5_000,
  );
  expect(write).toBe(true);
  expect((await once(peer, "exit"))[0]).toBe(0);
});
