import { expectDefined } from "@max/normalization-core";
import { describe, expect, it } from "vitest";
import { parseHookFrontmatter, resolveHookManifestMetadata } from "./frontmatter.js";

function requireString(value: string | undefined, label: string): string {
  if (typeof value !== "string") {
    throw new Error(`expected ${label}`);
  }
  return value;
}

describe("resolveHookManifestMetadata", () => {
  it("returns undefined when metadata is missing", () => {
    const frontmatter = { name: "no-metadata" };
    const result = resolveHookManifestMetadata(frontmatter);
    expect(result).toBeUndefined();
  });

  it("handles install specs", () => {
    const frontmatter = {
      metadata: JSON.stringify({
        max: {
          events: ["command"],
          install: [
            { id: "bundled", kind: "bundled", label: "Bundled with Max" },
            { id: "npm", kind: "npm", package: "@max/hook" },
          ],
        },
      }),
    };

    const result = resolveHookManifestMetadata(frontmatter);
    expect(result?.install).toHaveLength(2);
    expect(expectDefined(result?.install?.[0], "result?.install?.[0] test invariant").kind).toBe(
      "bundled",
    );
    expect(expectDefined(result?.install?.[1], "result?.install?.[1] test invariant").kind).toBe(
      "npm",
    );
    expect(expectDefined(result?.install?.[1], "result?.install?.[1] test invariant").package).toBe(
      "@max/hook",
    );
  });

  it("handles os restrictions", () => {
    const frontmatter = {
      metadata: JSON.stringify({
        max: {
          events: ["command"],
          os: ["darwin", "linux"],
        },
      }),
    };

    const result = resolveHookManifestMetadata(frontmatter);
    expect(result?.os).toEqual(["darwin", "linux"]);
  });

  it("parses real session-memory HOOK.md format", () => {
    const content = `---
name: session-memory
description: "Save session context to memory when a session is reset"
homepage: https://docs.max.ai/automation/hooks#session-memory
metadata:
  {
    "max":
      {
        "emoji": "💾",
        "events": ["command:new", "command:reset", "session:auto-reset"],
        "requires": { "config": ["workspace.dir"] },
        "install": [{ "id": "bundled", "kind": "bundled", "label": "Bundled with Max" }],
      },
  }
---

# Session Memory Hook
`;

    const frontmatter = parseHookFrontmatter(content);
    expect(frontmatter.name).toBe("session-memory");
    expect(requireString(frontmatter.metadata, "session-memory metadata")).toContain(
      '"command:reset"',
    );

    const max = expectDefined(resolveHookManifestMetadata(frontmatter), "hook metadata");
    expect(max.emoji).toBe("💾");
    expect(max.events).toEqual(["command:new", "command:reset", "session:auto-reset"]);
    expect(max.requires?.config).toEqual(["workspace.dir"]);
    expect(expectDefined(max.install?.[0], "max.install?.[0] test invariant").kind).toBe(
      "bundled",
    );
  });
});
