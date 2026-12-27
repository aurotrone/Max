import { afterEach, expect, it } from "vitest";
import { useAutoCleanupTempDirTracker } from "../../test/helpers/temp-dir.js";
import { listDirectoryTreeStrictSync } from "../infra/directory-walk.js";
import {
  closeMaxAgentDatabasesAsync,
  openMaxAgentDatabase,
} from "./max-agent-db.js";
import {
  closeMaxStateDatabaseForTest,
  openMaxStateDatabase,
} from "./max-state-db.js";

const tempDirs = useAutoCleanupTempDirTracker(afterEach);

it("writes no clean-close sidecar when agent and state databases close cleanly", async () => {
  const env = { MAX_STATE_DIR: tempDirs.make("agent-no-seal-") };
  const agent = openMaxAgentDatabase({ agentId: "main", env });
  agent.db.exec("INSERT INTO auth_profile_state VALUES ('kept', '{}', 1)");
  openMaxStateDatabase({ env });
  await closeMaxAgentDatabasesAsync();
  closeMaxStateDatabaseForTest();

  const files = listDirectoryTreeStrictSync(env.MAX_STATE_DIR).map(
    ({ relativePath }) => relativePath,
  );
  expect(files.filter((file) => file.endsWith("max-agent.sqlite"))).toHaveLength(1);
  expect(files.filter((file) => file.endsWith(".seal"))).toEqual([]);
});
