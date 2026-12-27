import path from "node:path";
import { expect, it } from "vitest";
import { resolveStateDir } from "../config/state-dir.js";
import { withMockedPlatform } from "../test-utils/vitest-spies.js";
import {
  mergeGatewayServiceEnv,
  resolveWindowsServiceCommandProfile,
} from "./service-env-merge.js";
import type { GatewayServiceCommandConfig } from "./service-types.js";

const saved = { MAX_PROFILE: "saved" };
it.each(["darwin", "linux", "win32"] as const)(
  "keeps caller state selectors out of installed payloads on %s",
  (platform) =>
    withMockedPlatform(platform, () => {
      const home = path.resolve("service-home");
      const caller = {
        HOME: home,
        MAX_HOME: path.join(home, "caller-home"),
        MAX_STATE_DIR: path.join(home, "caller-state"),
        MAX_PROFILE: "caller",
        MAX_CONFIG_PATH: path.join(home, "caller.json"),
      };
      for (const environment of [undefined, {}]) {
        const merged = mergeGatewayServiceEnv(caller, {
          programArguments: ["node", "max.mjs", "gateway"],
          environment,
        });
        expect(resolveStateDir(merged)).toBe(path.join(home, ".max"));
        expect(merged.MAX_CONFIG_PATH).toBeUndefined();
      }
    }),
);
const executable = "max.exe|gateway";
const node = "node.exe|--import|bootstrap.mjs|max.mjs";
const configPath = (dir: string) => path.join(dir, "max.json");
type Environment = GatewayServiceCommandConfig["environment"];
const profileCases: Array<[string, Environment?, string?, ("argv" | "environment" | "default")?]> =
  [
    [`${node}|--profile=ops|gateway`, saved, "ops", "argv"],
    ["max.exe|--dev|gateway", saved, "dev", "argv"],
    ["max.exe|gateway|--dev", { max_profile: "saved" }, "saved", "environment"],
    [executable, undefined, "default", "default"],
    [executable, { MAX_PROFILE: "Default" }, "default", "environment"],
    [""],
    ["node.exe|"],
    ["node.exe|--unknown-runtime-flag|max.mjs|gateway"],
    ["max.exe|--profile|bad profile|gateway"],
    ["max.exe|--profile=rescue|gateway", { MAX_PROFILE: "bad profile" }],
  ];
it.each(profileCases)(
  "resolves Windows service profile: %s without rewriting command evidence",
  (argv, environment, profile, source) => {
    const command = { programArguments: argv ? argv.split("|") : [], environment };
    const captured = structuredClone(command);

    expect(resolveWindowsServiceCommandProfile(command)).toEqual(
      profile === undefined ? { kind: "unavailable" } : { kind: "resolved", profile, source },
    );
    expect(command).toEqual(captured);
  },
);
it.each([
  { platform: "win32", lowercase: false, direct: false },
  { platform: "win32", lowercase: false, direct: true },
  { platform: "win32", lowercase: true, direct: false },
  { platform: "linux", lowercase: false, direct: false },
] as const)(
  "projects argv profile on $platform with lowercase=$lowercase direct=$direct without redirecting native service identity",
  ({ platform, lowercase, direct }) => {
    withMockedPlatform(platform, () => {
      const home = path.resolve("service-profile-fixture");
      const savedDir = path.join(home, ".max-saved");
      const rescueDir = path.join(home, ".max-rescue");
      const serviceIdentity = {
        MAX_LAUNCHD_LABEL: "caller-agent",
        MAX_SYSTEMD_UNIT: "caller-unit.service",
        DBUS_SESSION_BUS_ADDRESS: "unix:path=/caller-bus",
        USER: "caller",
      };
      const identity = direct ? {} : serviceIdentity;
      const caller = {
        HOME: home,
        MAX_WINDOWS_TASK_NAME: "Services\\Selected",
        ...identity,
      };
      const command: GatewayServiceCommandConfig = direct
        ? { programArguments: ["max.exe", "--profile=rescue", "gateway"] }
        : {
            programArguments: `${node}|--profile|rescue|gateway`.split("|"),
            environment: {
              MAX_PROFILE: "saved",
              MAX_STATE_DIR: savedDir,
              MAX_CONFIG_PATH: configPath(savedDir),
              MAX_WINDOWS_TASK_NAME: "Max Gateway (saved)",
              MAX_LAUNCHD_LABEL: "ai.max.saved",
              MAX_SYSTEMD_UNIT: "max-gateway-saved.service",
              MAX_SERVICE_MARKER: "max",
              MAX_SERVICE_KIND: "gateway",
              DBUS_SESSION_BUS_ADDRESS: "unix:path=/payload-bus",
              USER: "payload",
            },
          };
      const lower = (env: NonNullable<GatewayServiceCommandConfig["environment"]>) =>
        Object.fromEntries(Object.entries(env).map(([key, value]) => [key.toLowerCase(), value]));
      const baseEnv = lowercase ? lower(caller) : caller;
      if (lowercase) {
        command.environment = lower(command.environment!);
      }
      const captured = structuredClone({ baseEnv, command });

      const merged = mergeGatewayServiceEnv(baseEnv, command);

      const windows = platform === "win32";
      const expectedConfig = direct
        ? configPath(rescueDir)
        : windows
          ? undefined
          : configPath(savedDir);
      expect(merged.MAX_CONFIG_PATH).toBe(expectedConfig);
      expect(merged).toMatchObject({
        MAX_PROFILE: windows ? "rescue" : "saved",
        MAX_STATE_DIR: windows ? rescueDir : savedDir,
        MAX_WINDOWS_TASK_NAME: "Services\\Selected",
        ...identity,
      });
      expect({ baseEnv, command }).toEqual(captured);
    });
  },
);

it("keeps the caller's own gateway credentials when the unit runs as another account", () => {
  const caller = { MAX_GATEWAY_TOKEN: "caller-token", MAX_GATEWAY_PORT: "29172" };
  const command: GatewayServiceCommandConfig = {
    programArguments: ["node", "max.mjs", "gateway", "--port", "29171"],
    environment: { MAX_GATEWAY_TOKEN: "unit-token", MAX_GATEWAY_PORT: "29171" },
    foreignServiceAccount: "alice",
  };
  expect(mergeGatewayServiceEnv(caller, command)).toBe(caller);
  expect(
    mergeGatewayServiceEnv(caller, { ...command, foreignServiceAccount: undefined }),
  ).toMatchObject({ MAX_GATEWAY_TOKEN: "unit-token", MAX_GATEWAY_PORT: "29171" });
});
