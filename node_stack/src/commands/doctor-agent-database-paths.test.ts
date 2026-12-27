import { afterEach, expect, it } from "vitest";
import { useAutoCleanupTempDirTracker } from "../../test/helpers/temp-dir.js";
import {
  closeMaxAgentDatabasesAsync,
  openMaxAgentDatabase,
} from "../state/max-agent-db.js";
import {
  closeMaxStateDatabaseAsync,
  closeMaxStateDatabaseForTest,
} from "../state/max-state-db.js";
import { listSqliteSidecars } from "../test-utils/store-snapshot.test-support.js";
import { noteDoctorAgentDatabasePathHealth } from "./doctor-agent-database-paths.js";

const tempDirs = useAutoCleanupTempDirTracker(afterEach);

afterEach(async () => {
  await closeMaxAgentDatabasesAsync();
  await closeMaxStateDatabaseAsync();
});

it("takes the repair's write path for a registry no connection holds, leaving no sidecars", async () => {
  const root = tempDirs.make("max-doctor-agent-paths-");
  const env = { MAX_STATE_DIR: root } as NodeJS.ProcessEnv;
  openMaxAgentDatabase({ agentId: "main", env });
  await closeMaxAgentDatabasesAsync();
  await closeMaxStateDatabaseAsync();
  expect(listSqliteSidecars(root)).toEqual([]);

  expect(noteDoctorAgentDatabasePathHealth({ env, shouldRepair: true })).toEqual([]);
  closeMaxStateDatabaseForTest();

  expect(listSqliteSidecars(root)).toEqual([]);
});
