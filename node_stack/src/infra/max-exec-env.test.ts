import { describe, expect, it } from "vitest";
import { deleteTestEnvValue, setTestEnvValue } from "../test-utils/env.js";
import {
  ensureMaxExecMarkerOnProcess,
  markMaxExecEnv,
  MAX_CLI_ENV_VAR,
} from "./max-exec-env.js";

const MAX_CLI_ENV_VALUE = "1";

describe("markMaxExecEnv", () => {
  it("returns a cloned env object with the exec marker set", () => {
    const env = { PATH: "/usr/bin", MAX_CLI: "0" };
    const marked = markMaxExecEnv(env);

    expect(marked).toEqual({
      PATH: "/usr/bin",
      MAX_CLI: MAX_CLI_ENV_VALUE,
    });
    expect(marked).not.toBe(env);
    expect(env.MAX_CLI).toBe("0");
  });
});

describe("ensureMaxExecMarkerOnProcess", () => {
  it("overwrites an existing marker on the provided process env", () => {
    const env = { PATH: "/usr/bin", [MAX_CLI_ENV_VAR]: "0" };
    expect(ensureMaxExecMarkerOnProcess(env)).toBe(env);
    expect(env[MAX_CLI_ENV_VAR]).toBe(MAX_CLI_ENV_VALUE);
  });

  it("defaults to mutating process.env when no env object is provided", () => {
    const previous = process.env[MAX_CLI_ENV_VAR];
    deleteTestEnvValue(MAX_CLI_ENV_VAR);

    try {
      expect(ensureMaxExecMarkerOnProcess()).toBe(process.env);
      expect(process.env[MAX_CLI_ENV_VAR]).toBe(MAX_CLI_ENV_VALUE);
    } finally {
      if (previous === undefined) {
        deleteTestEnvValue(MAX_CLI_ENV_VAR);
      } else {
        setTestEnvValue(MAX_CLI_ENV_VAR, previous);
      }
    }
  });
});
