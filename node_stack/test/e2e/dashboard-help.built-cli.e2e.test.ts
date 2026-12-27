import path from "node:path";
import { afterEach, expect, it } from "vitest";
import { runCliProcessChild } from "../../src/cli/cli-process-child.test-helpers.js";
import { useAutoCleanupTempDirTracker } from "../helpers/temp-dir.js";

const tempDirs = useAutoCleanupTempDirTracker(afterEach);

it.each([
  { surface: "root", args: ["--help"] },
  { surface: "dashboard", args: ["dashboard", "--help"] },
])("describes the local Control UI in compiled $surface help", async ({ args }) => {
  const home = tempDirs.make("max-dashboard-help-");
  const result = await runCliProcessChild({
    nodeArgs: [path.resolve("max.mjs"), ...args],
    cwd: home,
    env: {
      PATH: path.dirname(process.execPath),
      HOME: home,
      USERPROFILE: home,
      MAX_HOME: home,
      MAX_STATE_DIR: path.join(home, "state"),
      MAX_CONFIG_PATH: path.join(home, "max.json"),
      NO_COLOR: "1",
    },
  });

  expect(result.code, result.stderr).toBe(0);
  expect(result.stderr).toBe("");
  expect(result.stdout).toContain("Open the Control UI for the local Gateway");
  expect(result.stdout).not.toContain("with your current token");
});
