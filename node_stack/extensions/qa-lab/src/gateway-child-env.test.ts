import { lstat } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createQaGatewaySetupHarness } from "./gateway-child-setup.test-support.js";

const setup = createQaGatewaySetupHarness();
afterEach(() => setup.cleanup());

describe("QA child service identity", () => {
  it.skipIf(process.platform === "win32")("creates private state, home and XDG roots", async () => {
    const { tempRoot } = await setup.prepare();
    for (const name of ["state", "home", "xdg-config", "xdg-data", "xdg-cache"]) {
      expect((await lstat(path.join(tempRoot, name))).mode & 0o777, name).toBe(0o700);
    }
  });

  it("keeps cron suppression under the child's runtime controls", async () => {
    expect(
      (await setup.prepare({}, { MAX_SKIP_CRON: "1" })).env.MAX_SKIP_CRON,
    ).toBeUndefined();
    expect(
      (
        await setup.prepare(
          {
            runtimeEnvPatch: { MAX_SKIP_CRON: "1" },
          },
          { MAX_SKIP_CRON: "1" },
        )
      ).env.MAX_SKIP_CRON,
    ).toBe("1");
  });

  it.each(["parent", "runtime patch"])(
    "keeps %s supervision out of QA-owned children",
    async (source) => {
      const supervisorEnv = {
        MAX_SUPERVISOR_MODE: "external",
        MAX_LAUNCHD_LABEL: "ai.max.gateway",
        LAUNCH_JOB_LABEL: "ai.max.gateway",
        LAUNCH_JOB_NAME: "ai.max.gateway",
        XPC_SERVICE_NAME: "ai.max.gateway",
        MAX_SYSTEMD_UNIT: "max-gateway.service",
        INVOCATION_ID: "synthetic-parent-invocation",
        SYSTEMD_EXEC_PID: "1234",
        JOURNAL_STREAM: "8:1234",
        MAX_WINDOWS_TASK_NAME: "Max Gateway",
        MAX_SERVICE_MARKER: "max",
        MAX_SERVICE_KIND: "gateway",
      };
      const child = await setup.prepare(
        {
          runtimeEnvPatch:
            source === "runtime patch"
              ? { ...supervisorEnv, MAX_PROFILE: "operator" }
              : undefined,
        },
        source === "parent" ? { ...supervisorEnv, MAX_PROFILE: "operator" } : {},
      );
      const { env } = child;

      for (const key of Object.keys(supervisorEnv)) {
        expect(env[key], key).toBeUndefined();
      }
      expect(env.MAX_NO_RESPAWN).toBe("1");
      expect(env.MAX_GATEWAY_HOST_LIFELINE).toBe("stdin");
      expect(env.MAX_PROFILE).toMatch(/^[a-z0-9][a-z0-9_-]{0,63}$/u);
      expect(env.MAX_PROFILE).not.toBe("operator");
      expect(env.MAX_PROFILE).not.toBe("default");
      expect(env.MAX_PROFILE).toBe((await child.prepareAttempt()).env.MAX_PROFILE);
      expect(env.MAX_PROFILE).not.toBe((await setup.prepare()).env.MAX_PROFILE);
      expect(env.MAX_STATE_DIR).toBe(child.stateDir);
      expect(env.MAX_CONFIG_PATH).toBe(child.configPath);
    },
  );
});
