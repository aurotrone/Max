import { afterEach, describe, expect, it, vi } from "vitest";
import { buildPlatformRuntimeLogHints, buildPlatformServiceStartHints } from "./runtime-hints.js";

afterEach(() => vi.unstubAllGlobals());

describe("buildPlatformRuntimeLogHints", () => {
  it("renders launchd log hints on darwin", () => {
    expect(
      buildPlatformRuntimeLogHints({
        platform: "darwin",
        env: {
          HOME: "/Users/test",
          MAX_STATE_DIR: "/tmp/max-state",
          MAX_LOG_PREFIX: "gateway",
        },
        systemdServiceName: "max-gateway",
        windowsTaskName: "Max Gateway",
      }),
    ).toEqual([
      "Launchd stdout and stderr (if installed): /Users/test/Library/Logs/max/gateway.log",
      "Restart attempts: /tmp/max-state/logs/gateway-restart.log",
    ]);
  });

  it("renders systemd and windows hints by platform", () => {
    expect(
      buildPlatformRuntimeLogHints({
        platform: "linux",
        env: {
          MAX_STATE_DIR: "/tmp/max-state",
        },
        systemdServiceName: "max-gateway",
        windowsTaskName: "Max Gateway",
      }),
    ).toEqual([
      "Logs: journalctl --user -u max-gateway.service -n 200 --no-pager",
      "Restart attempts: /tmp/max-state/logs/gateway-restart.log",
    ]);
    expect(
      buildPlatformRuntimeLogHints({
        platform: "win32",
        env: {
          MAX_STATE_DIR: "/tmp/max-state",
        },
        systemdServiceName: "max-gateway",
        windowsTaskName: "Max Gateway",
      }),
    ).toEqual([
      'Logs: schtasks /Query /TN "Max Gateway" /V /FO LIST',
      "Restart attempts: /tmp/max-state/logs/gateway-restart.log",
    ]);
  });
});

describe("buildPlatformServiceStartHints", () => {
  it("builds platform-specific service start hints", () => {
    vi.stubGlobal("process", { ...process, platform: "darwin" });
    expect(
      buildPlatformServiceStartHints({
        installHint: "max gateway install",
        startCommand: "max gateway",
        launchAgentPlistPath: "~/Library/LaunchAgents/com.max.gateway.plist",
        systemdServiceName: "max-gateway",
        windowsTaskName: "Max Gateway",
      }),
    ).toEqual([
      "max gateway install",
      "max gateway",
      "launchctl bootstrap gui/$UID ~/Library/LaunchAgents/com.max.gateway.plist",
    ]);
    vi.stubGlobal("process", { ...process, platform: "linux" });
    expect(
      buildPlatformServiceStartHints({
        installHint: "max gateway install",
        startCommand: "max gateway",
        launchAgentPlistPath: "~/Library/LaunchAgents/com.max.gateway.plist",
        systemdServiceName: "max-gateway",
        windowsTaskName: "Max Gateway",
      }),
    ).toEqual([
      "max gateway install",
      "max gateway",
      "systemctl --user start max-gateway.service",
    ]);
  });
});
