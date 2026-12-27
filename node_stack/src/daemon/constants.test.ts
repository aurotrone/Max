import { expect, it } from "vitest";
import {
  resolveGatewayNativeServiceIdentityConflict,
  resolveGatewayProfileSuffix,
  resolveGatewayServiceDescription,
  resolveGatewaySystemdServiceNameCandidates,
  resolveNodeServiceIdentityEnvironment,
} from "./constants.js";

it.each([
  [undefined, "ai.max.node", "max-node", "Max Node", "node"],
  ["default", "ai.max.node", "max-node", "Max Node", "node"],
  ["work", "ai.max.node.work", "max-node-work", "Max Node (work)", "node-work"],
])("scopes node service identities to profile %s", (profile, launchd, systemd, windows, log) => {
  expect(resolveNodeServiceIdentityEnvironment({ MAX_PROFILE: profile })).toMatchObject({
    MAX_LAUNCHD_LABEL: launchd,
    MAX_SYSTEMD_UNIT: systemd,
    MAX_WINDOWS_TASK_NAME: windows,
    MAX_LOG_PREFIX: log,
  });
});

it.each([
  [undefined, ["max-gateway", "max"]],
  ["default", ["max-gateway", "max"]],
  ["lisa", ["max-gateway-lisa", "max-lisa"]],
  ["node", ["max-gateway-node"]],
  ["gateway", ["max-gateway-gateway"]],
  ["gateway-lisa", ["max-gateway-gateway-lisa"]],
] as const)("resolves canonical and unambiguous legacy candidates for %s", (profile, expected) => {
  expect(resolveGatewaySystemdServiceNameCandidates(profile)).toEqual(expected);
});

it.each([
  ["darwin", "MAX_LAUNCHD_LABEL", "ai.max.gateway"],
  ["linux", "MAX_SYSTEMD_UNIT", "max-gateway.service"],
  ["win32", "MAX_WINDOWS_TASK_NAME", "\\Max Gateway (other)"],
] as const)("rejects %s identity overrides for named profiles", (platform, envKey, value) => {
  expect(
    resolveGatewayNativeServiceIdentityConflict(
      { MAX_PROFILE: "work", [envKey]: value },
      platform,
    ),
  ).toMatchObject({ envKey });
});

it.each([
  ["linux", { MAX_PROFILE: "work", MAX_SYSTEMD_UNIT: "max-gateway-work" }],
  ["linux", { MAX_SYSTEMD_UNIT: "custom-gateway.service" }],
  ["win32", { MAX_PROFILE: "work", MAX_WINDOWS_TASK_NAME: "Max Gateway (work)" }],
] as const)("accepts canonical or default-profile %s identities: %j", (platform, env) => {
  expect(resolveGatewayNativeServiceIdentityConflict(env, platform)).toBeNull();
});

it("trims whitespace from profile suffixes", () => {
  expect(resolveGatewayProfileSuffix("  staging  ")).toBe("-staging");
});

it.each([
  [{ MAX_PROFILE: "work" }, "Max Gateway (profile: work)"],
  [{ MAX_SERVICE_VERSION: "2026.1.10" }, "Max Gateway"],
] as const)(
  "describes the service using profile, not legacy version metadata: %j",
  (env, expected) => {
    expect(resolveGatewayServiceDescription({ env })).toBe(expected);
  },
);
