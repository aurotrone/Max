import path from "node:path";
import { describe, expect, it } from "vitest";
import { resolveConfigPathCandidate } from "./config.js";
import { withTempHome } from "./test-helpers.js";

describe("Nix integration config selection", () => {
  it("expands ~ in MAX_CONFIG_PATH override", async () => {
    await withTempHome(async (home) => {
      expect(
        resolveConfigPathCandidate(
          { MAX_HOME: home, MAX_CONFIG_PATH: "~/.max/custom.json" },
          () => home,
        ),
      ).toBe(path.join(home, ".max", "custom.json"));
    });
  });
});
