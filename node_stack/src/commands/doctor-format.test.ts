import { expect, it } from "vitest";
import { buildGatewayRuntimeHints } from "./doctor-format.js";

it.each([
  [
    "win32",
    { status: "stopped", state: "Disabled" },
    ["max --profile work gateway start", "max --profile work doctor --fix"],
  ],
  [
    "darwin",
    { status: "unknown", missingGuiSession: true },
    ["logged-in macOS GUI session", "max --profile work gateway restart"],
  ],
] as const)("renders %s recovery for the selected profile", async (platform, runtime, expected) => {
  const hints = (
    await buildGatewayRuntimeHints(runtime, {
      platform,
      env: { MAX_PROFILE: "work" },
    })
  ).join("\n");
  for (const text of expected) {
    expect(hints).toContain(text);
  }
  expect(hints).not.toContain("likely exited immediately");
});

it.each(["user", "system"] as const)("inspects the %s systemd cgroup", async (scope) => {
  const systemd = {
    scope,
    unit: "max-gateway.service",
    killMode: "process",
    tasksCurrent: 807,
    memoryCurrent: 11_918_534_246,
  };
  const hints = (
    await buildGatewayRuntimeHints({ status: "running", systemd }, { platform: "linux", env: {} })
  ).join("\n");
  expect(hints).toContain("cgroup hygiene: KillMode=process, tasks=807, memory=11.1GiB");
  expect(hints).toContain(`systemctl --${scope} show max-gateway.service`);
  expect(hints).toContain(
    `systemd-cgls ${scope === "system" ? "--unit" : "--user-unit"} max-gateway.service`,
  );
  expect(hints).toContain("max gateway restart");
});

it.each([
  [
    { status: "stopped", systemd: { scope: "system", unit: "max.service" } },
    {},
    ["journalctl --system -u max.service -n 200 --no-pager"],
    "journalctl --user",
  ],
  [
    { status: "unknown", detail: "System has not been booted with systemd as init system" },
    { WSL_DISTRO_NAME: "Ubuntu" },
    ["[boot]\\nsystemd=true", "wsl --shutdown", "systemctl --user status"],
    "systemd user services are unavailable",
  ],
  [
    {
      status: "unknown",
      detail: "service runtime inspection failed; retry with max status --deep",
      inspectionFailure: {
        code: "service-runtime-inspection-failed",
        detail: "systemctl --user unavailable: Failed to connect to bus",
      },
    },
    {},
    ["systemd user services are unavailable"],
    undefined,
  ],
  [
    {
      status: "stopped",
      state: "failed",
      systemd: { result: "exit-code", nRestarts: 5, startLimitBurst: 5 },
    },
    {},
    ["systemd stopped restarting", "max gateway restart"],
    "likely exited immediately",
  ],
] as const)("renders Linux recovery for %j", async (runtime, env, expected, excluded) => {
  const hints = (await buildGatewayRuntimeHints(runtime, { platform: "linux", env })).join("\n");
  for (const text of expected) {
    expect(hints).toContain(text);
  }
  if (excluded) {
    expect(hints).not.toContain(excluded);
  }
});
