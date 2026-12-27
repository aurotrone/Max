import { expect, it } from "vitest";
import { detectGatewayRespawnSupervisor, detectRespawnSupervisor } from "./supervisor-markers.js";

const service = { MAX_SERVICE_MARKER: " max ", MAX_SERVICE_KIND: " gateway " };
const worker = { ...service, MAX_SERVICE_KIND: "worker" };
const foreign = { ...service, MAX_SERVICE_MARKER: "other" };
const macApp = { XPC_SERVICE_NAME: "ai.max.mac" };
type Case = [
  NodeJS.Platform,
  NodeJS.ProcessEnv,
  ReturnType<typeof detectRespawnSupervisor>,
  boolean?,
];

it.each<Case>([
  ["darwin", { MAX_LAUNCHD_LABEL: " ai.max.gateway " }, "launchd"],
  ["darwin", { MAX_LAUNCHD_LABEL: "   " }, null],
  ["darwin", { LAUNCH_JOB_LABEL: "ai.max.gateway" }, "launchd"],
  ["darwin", { XPC_SERVICE_NAME: "ai.max.gateway" }, "launchd"],
  ["darwin", { LAUNCH_JOB_NAME: "ai.max.work", MAX_PROFILE: "work" }, "launchd"],
  ["darwin", { LAUNCH_JOB_LABEL: "ai.max.mac" }, null],
  ["darwin", macApp, null],
  ["linux", service, null],
  ["linux", service, "systemd", true],
  ["linux", worker, null, true],
  ["linux", foreign, null, true],
  ["win32", { MAX_WINDOWS_TASK_NAME: "Max Gateway" }, "schtasks"],
  ["win32", service, "schtasks"],
  ["win32", worker, null],
  ["win32", foreign, null],
  ["freebsd", { LAUNCH_JOB_LABEL: "ai.max.gateway" }, null],
])("detects %s supervisor from %j", (platform, env, expected, optIn = false) => {
  expect(
    detectRespawnSupervisor(env, platform, {
      includeLinuxMaxGatewayServiceMarker: optIn,
    }),
  ).toBe(expected);
});

it("keeps external ownership separate from native supervisor detection", () => {
  const env = {
    MAX_SUPERVISOR_MODE: "external",
    MAX_LAUNCHD_LABEL: "ai.max.gateway",
  };

  expect(detectGatewayRespawnSupervisor(env, "darwin")).toBe("external");
  expect(detectRespawnSupervisor(env, "darwin")).toBe("launchd");
});
