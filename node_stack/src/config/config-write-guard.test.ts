import { describe, expect, it } from "vitest";
import {
  assertConfigWriteAllowedInCurrentMode,
  ConfigReadOnlyError,
  NixModeConfigMutationError,
} from "./config-write-guard.js";

describe("config write policy", () => {
  it.each([undefined, "true"])("leaves writes enabled for MAX_CONFIG_READONLY=%s", (value) => {
    expect(() =>
      assertConfigWriteAllowedInCurrentMode({ env: { MAX_CONFIG_READONLY: value } }),
    ).not.toThrow();
  });

  it("reports external management without Nix guidance", () => {
    const run = () =>
      assertConfigWriteAllowedInCurrentMode({
        env: { MAX_CONFIG_READONLY: "1" },
        configPath: "/managed/max.json",
      });
    expect(run).toThrow(ConfigReadOnlyError);
    expect(run).toThrow("external deployment source");
    expect(run).toThrow("/managed/max.json");
    expect(run).not.toThrow(/Nix|nix-max/);
  });

  it.each([undefined, "1"])(
    "preserves Nix policy and guidance with MAX_CONFIG_READONLY=%s",
    (value) => {
      expect(() =>
        assertConfigWriteAllowedInCurrentMode({
          env: { MAX_NIX_MODE: "1", MAX_CONFIG_READONLY: value },
        }),
      ).toThrow(NixModeConfigMutationError);
    },
  );
});
