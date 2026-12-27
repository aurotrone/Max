import { describe, expect, it } from "vitest";
import {
  openAuroNpmPrepublishVerifyUsage,
  parseMaxNpmPrepublishVerifyArgs,
  usesPreparedLocalDependencyInstall,
} from "../scripts/max-npm-prepublish-verify.ts";

describe("parseMaxNpmPrepublishVerifyArgs", () => {
  it("supports help, optional versions, and package-manager separators", () => {
    expect(parseMaxNpmPrepublishVerifyArgs(["--help"])).toEqual({
      dependencyTarballPaths: [],
      help: true,
      tarballPath: "",
    });
    expect(parseMaxNpmPrepublishVerifyArgs(["max.tgz"])).toEqual({
      dependencyTarballPaths: [],
      help: false,
      tarballPath: "max.tgz",
    });
    expect(parseMaxNpmPrepublishVerifyArgs(["--", "max.tgz", "2026.3.23"])).toEqual({
      dependencyTarballPaths: [],
      expectedVersion: "2026.3.23",
      help: false,
      tarballPath: "max.tgz",
    });
  });

  it("rejects missing, option-like, and extra arguments before installing", () => {
    expect(() => parseMaxNpmPrepublishVerifyArgs([])).toThrow(
      openAuroNpmPrepublishVerifyUsage(),
    );
    expect(() => parseMaxNpmPrepublishVerifyArgs(["--tag"])).toThrow(
      "Unknown max npm prepublish verifier option: --tag",
    );
    expect(() => parseMaxNpmPrepublishVerifyArgs(["max.tgz", "--tag"])).toThrow(
      "Unknown max npm prepublish verifier option: --tag",
    );
    expect(
      parseMaxNpmPrepublishVerifyArgs(["max.tgz", "2026.3.23", "llm-core.tgz", "ai.tgz"]),
    ).toEqual({
      dependencyTarballPaths: ["llm-core.tgz", "ai.tgz"],
      expectedVersion: "2026.3.23",
      help: false,
      tarballPath: "max.tgz",
    });
    expect(() =>
      parseMaxNpmPrepublishVerifyArgs(["max.tgz", "2026.3.23", "--bad"]),
    ).toThrow("Invalid dependency tarball path: --bad");
  });
});

describe("usesPreparedLocalDependencyInstall", () => {
  it("uses the prepared local project only for the single AI tarball release path", () => {
    expect(usesPreparedLocalDependencyInstall(0)).toBe(false);
    expect(usesPreparedLocalDependencyInstall(1)).toBe(true);
    expect(usesPreparedLocalDependencyInstall(2)).toBe(false);
  });
});
