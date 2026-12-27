import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { withTempDirSync } from "../test-helpers/temp-dir.js";

let formatConfigFilePath: typeof import("./logging.js").formatConfigFilePath;
let formatConfigUpdatedMessage: typeof import("./logging.js").formatConfigUpdatedMessage;
let logConfigUpdated: typeof import("./logging.js").logConfigUpdated;

beforeAll(async () => {
  ({ formatConfigFilePath, formatConfigUpdatedMessage, logConfigUpdated } =
    await import("./logging.js"));
});

beforeEach(() => {
  vi.stubEnv("MAX_CONFIG_PATH", "/tmp/max-dev/max.json");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("config logging", () => {
  it("formats the live config path when no explicit path is provided", () => {
    expect(formatConfigFilePath()).toBe("/tmp/max-dev/max.json");
    vi.stubEnv("MAX_CONFIG_PATH", "/tmp/max-next/max.json");
    expect(formatConfigFilePath()).toBe("/tmp/max-next/max.json");
  });

  it("logs the live config path when no explicit path is provided", () => {
    const runtime = { log: vi.fn(), error: vi.fn(), exit: vi.fn() };
    logConfigUpdated(runtime);
    expect(runtime.log).toHaveBeenCalledWith("Updated config: /tmp/max-dev/max.json");
    vi.stubEnv("MAX_CONFIG_PATH", "/tmp/max-next/max.json");
    logConfigUpdated(runtime);
    expect(runtime.log).toHaveBeenLastCalledWith(
      "Updated config: /tmp/max-next/max.json",
    );
  });

  it("formats backup as an indented detail when present", () => {
    withTempDirSync({ prefix: "max-config-log-" }, (dir) => {
      const configPath = path.join(dir, "max.json");
      const backupPath = `${configPath}.bak`;
      fs.writeFileSync(backupPath, "{}", "utf8");

      expect(
        formatConfigUpdatedMessage(configPath, {
          backupPath,
        }),
      ).toBe(`Updated config: ${configPath}\n  Backup: ${backupPath}`);
    });
  });
});
