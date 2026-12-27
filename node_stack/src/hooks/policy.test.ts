import { describe, expect, it } from "vitest";
import { resolveHookEntries } from "./policy.js";
import type { HookEntry, HookSource } from "./types.js";

function makeHookEntry(name: string, source: HookSource): HookEntry {
  return {
    hook: {
      name,
      description: `${name} description`,
      source,
      filePath: `/tmp/${source}/${name}/HOOK.md`,
      baseDir: `/tmp/${source}/${name}`,
      handlerPath: `/tmp/${source}/${name}/handler.js`,
    },
    frontmatter: {
      name,
    },
    metadata: {
      events: ["command:new"],
    },
    invocation: {
      enabled: true,
    },
  };
}

describe("hook policy", () => {
  describe("resolveHookEntries", () => {
    it("lets managed hooks override bundled and plugin hooks", () => {
      const bundled = makeHookEntry("shared", "max-bundled");
      const plugin = makeHookEntry("shared", "max-plugin");
      const managed = makeHookEntry("shared", "max-managed");

      const resolved = resolveHookEntries([bundled, plugin, managed]);
      expect(resolved).toHaveLength(1);
      expect(resolved[0]?.hook.source).toBe("max-managed");
    });

    it("prevents workspace hooks from overriding non-workspace hooks", () => {
      const managed = makeHookEntry("shared", "max-managed");
      const workspace = makeHookEntry("shared", "max-workspace");

      const resolved = resolveHookEntries([managed, workspace]);
      expect(resolved).toHaveLength(1);
      expect(resolved[0]?.hook.source).toBe("max-managed");
    });

    it.each([
      ["max-bundled", 0],
      ["max-plugin", 0],
      ["max-managed", 1],
      ["max-workspace", 1],
    ] as const)("preserves the duplicate winner for %s", (source, winner) => {
      const first = makeHookEntry("shared", source);
      const second = makeHookEntry("shared", source);

      const resolved = resolveHookEntries([first, second]);
      expect(resolved).toHaveLength(1);
      expect(resolved[0]).toBe([first, second][winner]);
    });
  });
});
