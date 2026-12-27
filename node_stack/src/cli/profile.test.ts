import path from "node:path";
import { describe, expect, it } from "vitest";
import { formatCliCommand } from "./command-format.js";
import { applyCliProfileEnv, parseCliProfileArgs } from "./profile.js";

function inheritedEnv(profile = "main", overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  const stateDir = `/home/peter/.max${profile === "default" ? "" : `-${profile}`}`;
  return {
    MAX_PROFILE: profile,
    MAX_STATE_DIR: stateDir,
    MAX_CONFIG_PATH: path.join(stateDir, "max.json"),
    ...overrides,
  };
}

function selectProfile(env: NodeJS.ProcessEnv, profile = "work") {
  applyCliProfileEnv({ profile, env, homedir: () => "/home/peter" });
}

const selectorKeys = [
  "MAX_LAUNCHD_LABEL",
  "MAX_SYSTEMD_UNIT",
  "MAX_WINDOWS_TASK_NAME",
];
const gatewaySelectors = ["ai.max.main", "max-gateway-main", "Max Gateway (main)"];
const nodeSelectors = ["ai.max.node", "max-node.service", "Max Node"];

function serviceEnv(selectors: string[], kind?: string, port?: string) {
  return inheritedEnv("main", {
    ...Object.fromEntries(selectorKeys.map((key, i) => [key, selectors[i]])),
    ...(kind ? { MAX_SERVICE_MARKER: "max", MAX_SERVICE_KIND: kind } : {}),
    ...(port ? { MAX_GATEWAY_PORT: port } : {}),
  });
}

describe("parseCliProfileArgs", () => {
  const argv = (args: string) => ["node", "max", ...args.split(" ")];
  it.each<[string, string | null, string?]>([
    ["--no-color gateway --dev --allow-unconfigured", null],
    ["qa matrix --profile fast --fail-fast", null],
    ["qa run --profile=release --output qa-report.md", "release", "qa run --output qa-report.md"],
  ])(
    "selects the root profile without consuming command-local flags: %j",
    (args, profile, remaining = args) => {
      expect(parseCliProfileArgs(argv(args))).toEqual({
        ok: true,
        profile,
        argv: argv(remaining),
      });
    },
  );

  it.each<[string, string | null]>([
    ["pair work:ABCD-EFGH", "work"],
    ["pair --yes work:abcdefgh", "work"],
    ["--profile work pair work:ABCD-EFGH", "work"],
    ["pair -- work:ABCD-EFGH", "work"],
    ["pair --timeout 5000 work:ABCD-EFGH", "work"],
    ["pair ABCD-EFGH", null],
    ["status work:ABCD-EFGH", null],
    ["--container demo pair work:ABCD-EFGH", null],
  ])("routes a pairing code to the profile it names: %s", (args, profile) => {
    expect(parseCliProfileArgs(argv(args))).toMatchObject({ ok: true, profile });
  });

  it("leaves a pairing code to the container a caller already selected", () => {
    expect(parseCliProfileArgs(argv("pair work:ABCD-EFGH"), "demo")).toMatchObject({
      ok: true,
      profile: null,
    });
  });

  it.each([
    "pair ../x:ABCD-EFGH",
    "pair :ABCD-EFGH",
    "--profile home pair work:ABCD-EFGH",
    "--profile home pair -- work:ABCD-EFGH",
  ])("rejects a pairing code whose profile is invalid or contradicts --profile: %s", (args) => {
    expect(parseCliProfileArgs(argv(args)).ok).toBe(false);
  });

  it.each(["--profile", "--dev --profile work status", "--profile work --dev status"])(
    "rejects invalid profile options: %s",
    (args) => {
      expect(parseCliProfileArgs(argv(args)).ok).toBe(false);
    },
  );
});

describe("applyCliProfileEnv", () => {
  const workStateDir = path.join(path.resolve("/home/peter"), ".max-work");
  it.each<[string, NodeJS.ProcessEnv, string, NodeJS.ProcessEnv]>([
    [
      "explicit paths",
      { MAX_PROFILE: "prod", MAX_STATE_DIR: "/custom", MAX_GATEWAY_PORT: "19099" },
      "dev",
      {
        MAX_PROFILE: "dev",
        MAX_STATE_DIR: "/custom",
        MAX_GATEWAY_PORT: "19099",
        MAX_CONFIG_PATH: path.join("/custom", "max.json"),
      },
    ],
    [
      "unmarked default profile",
      inheritedEnv("default", { MAX_PROFILE: undefined }),
      "work",
      inheritedEnv("work", {
        MAX_STATE_DIR: workStateDir,
        MAX_CONFIG_PATH: path.join(workStateDir, "max.json"),
      }),
    ],
    ["case-distinct profile", inheritedEnv("Main"), "main", inheritedEnv("main")],
  ])("switches %s without leaking another profile's paths", (_name, env, profile, expected) => {
    selectProfile(env, profile);
    expect(env).toEqual(expected);
  });

  it.each([
    ["gateway", "dev", "19001", undefined],
    ["node", "work", "19999", nodeSelectors],
    [undefined, "work", undefined, undefined],
  ] as const)("isolates profiles from %s service selectors", (kind, profile, port, selectors) => {
    const env = serviceEnv(
      kind === "node" ? nodeSelectors : gatewaySelectors,
      kind,
      kind === "node" ? "19999" : kind === "gateway" ? "18789" : undefined,
    );
    if (kind === "gateway") {
      env.MAX_SYSTEMD_UNIT += ".service";
    }
    selectProfile(env, profile);
    expect(selectorKeys.map((key) => env[key])).toEqual(
      selectors ?? [undefined, undefined, undefined],
    );
    expect(env.MAX_GATEWAY_PORT).toBe(port);
    if (kind === "gateway") {
      expect(env).toMatchObject({
        MAX_PROFILE: "dev",
        MAX_STATE_DIR: "/home/peter/.max-dev",
      });
      expect(env.MAX_CONFIG_PATH).toBeUndefined();
    }
  });
});

describe("formatCliCommand", () => {
  it.each<[string, NodeJS.ProcessEnv, string?]>([
    ["max doctor --fix", { MAX_PROFILE: "Default" }],
    ["max doctor --fix", { MAX_PROFILE: "bad profile" }],
    ["max --dev doctor", { MAX_PROFILE: "dev" }],
    [
      "max doctor --fix",
      { MAX_PROFILE: "  jbmax  " },
      "max --profile jbmax doctor --fix",
    ],
    ["max gateway status --deep", { MAX_CONTAINER_HINT: "demo; rm -rf /" }],
    ["npx max@2026.10.1 gateway status", { MAX_CONTAINER_HINT: "demo" }],
    ["max@2026.10.1 doctor --fix", { MAX_PROFILE: "work" }],
    ["max-2026.10.1 status", { MAX_CONTAINER_HINT: "demo" }],
    ["max-update --help", { MAX_PROFILE: "work" }],
    ["bunx max@latest doctor", { MAX_CONTAINER_HINT: "demo" }],
    ["pnpm max@latest doctor", { MAX_PROFILE: "work" }],
    [
      "pnpm max plugins update telegram",
      { MAX_CONTAINER_HINT: "demo", MAX_PROFILE: "work" },
      "pnpm max --container demo plugins update telegram",
    ],
  ])("formats %s with %j", (cmd, env, expected = cmd) => {
    expect(formatCliCommand(cmd, env)).toBe(expected);
  });
});
