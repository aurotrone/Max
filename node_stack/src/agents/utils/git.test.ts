import { describe, expect, it } from "vitest";
import { parseGitUrl } from "./git.js";

describe("parseGitUrl", () => {
  it("parses ordinary hosted git sources", () => {
    expect(parseGitUrl("git:github.com/max/example-plugin")).toMatchObject({
      type: "git",
      host: "github.com",
      path: "max/example-plugin",
    });
    expect(parseGitUrl("git:https://example.com/@team/example-plugin")).toMatchObject({
      host: "example.com",
      path: "@team/example-plugin",
    });
  });

  it.each([
    ["git:https://github.com/max/example-plugin.git@v1.2.3", "github.com"],
    ["git:git@github.com:max/example-plugin.git@feature/foo", "github.com"],
    ["git:example.com/max/example-plugin@main", "example.com"],
    ["git:gitlab.com/max/example-plugin@feature/foo", "gitlab.com"],
    ["git:https://example.com/@team/example-plugin@main", "example.com", "@team/example-plugin"],
  ])("ignores refs in the identity for %s", (source, host, path = "max/example-plugin") => {
    expect(parseGitUrl(source)).toMatchObject({ host, path });
  });

  it("rejects repository paths that could escape managed checkout roots", () => {
    expect(parseGitUrl("git:https://example.com/max/../outside")).toBeNull();
    expect(parseGitUrl("git:git@example.com:max/../outside")).toBeNull();
    expect(parseGitUrl("git:example.com/max/./outside")).toBeNull();
    expect(parseGitUrl("git:https://github.com/max/../outside@feature/foo")).toBeNull();
    expect(parseGitUrl("git:https://github.com/max/%2e%2e/outside")).toBeNull();
    expect(parseGitUrl("git:https://github.com/max/repo\\..\\outside")).toBeNull();
  });
});
