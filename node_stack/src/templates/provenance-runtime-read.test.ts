import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createTempDirTracker } from "../../test/helpers/temp-dir.js";
import { executeSqliteQuerySync, getNodeSqliteKysely } from "../infra/kysely-sync.js";
import type { DB } from "../state/max-state-db.generated.js";
import {
  closeMaxStateDatabaseAsync,
  closeMaxStateDatabaseForTest,
  openMaxStateDatabase,
  runMaxStateWriteTransaction,
} from "../state/max-state-db.js";
import {
  prepareTemplateInstallSchemaVersions,
  readCachedTemplateInstallSchemaVersions,
} from "./provenance-runtime-read.js";
import { makeProvenancePlan, seedLegacyTemplateInstall } from "./provenance.test-helpers.js";

const tempDirs = createTempDirTracker();
const emptyOwnership = { kind: "ready", schemaVersions: new Map() };
const snapshot = async (options: Parameters<typeof prepareTemplateInstallSchemaVersions>[0]) => {
  (await prepareTemplateInstallSchemaVersions(options)).publish();
  return readCachedTemplateInstallSchemaVersions(options);
};
afterEach(async () => {
  await closeMaxStateDatabaseAsync();
  closeMaxStateDatabaseForTest();
  tempDirs.cleanup();
});

describe("Template runtime provenance cache", () => {
  it.each(["absent", "existing"])(
    "reads empty %s state without WAL/SHM sidecars",
    async (state) => {
      const root = tempDirs.make("max-template-runtime-provenance-empty-");
      const options = { env: { MAX_STATE_DIR: root } };
      if (state === "existing") {
        openMaxStateDatabase(options);
        closeMaxStateDatabaseForTest();
      }
      expect(await snapshot(options)).toMatchObject(emptyOwnership);
      const stateFile = join(root, "state", "max.sqlite");
      expect(["-wal", "-shm"].map((suffix) => existsSync(stateFile + suffix))).toEqual([
        false,
        false,
      ]);
    },
  );

  it("reloads legacy ownership after closure and fails closed when the database disappears", async () => {
    const root = tempDirs.make("max-template-runtime-provenance-");
    const options = { env: { MAX_STATE_DIR: root } };
    const database = openMaxStateDatabase(options);

    expect(await snapshot(options)).toMatchObject(emptyOwnership);

    const { plan } = await makeProvenancePlan(root, { schemaVersion: 1, agent: { id: "worker" } });
    const { schemaVersion, agentConfigDigest } = seedLegacyTemplateInstall(plan, options);
    await closeMaxStateDatabaseAsync();
    expect(await snapshot(options)).toMatchObject({
      kind: "ready",
      schemaVersions: new Map([["worker", { kind: "ok", schemaVersion, agentConfigDigest }]]),
    });

    runMaxStateWriteTransaction(
      ({ db }) =>
        executeSqliteQuerySync(
          db,
          getNodeSqliteKysely<Pick<DB, "template_installs">>(db)
            .deleteFrom("template_installs")
            .where("agent_id", "=", "worker"),
        ),
      options,
    );
    await closeMaxStateDatabaseAsync();
    expect(await snapshot(options)).toEqual(emptyOwnership);

    seedLegacyTemplateInstall(plan, options);
    await closeMaxStateDatabaseAsync();
    (await prepareTemplateInstallSchemaVersions(options)).publish();

    openMaxStateDatabase(options);
    await closeMaxStateDatabaseAsync();
    rmSync(database.path);
    expect(await snapshot(options)).toMatchObject({
      kind: "state-error",
      knownAgentIds: new Set(["worker"]),
      ownershipUnknown: true,
    });
  });
});
