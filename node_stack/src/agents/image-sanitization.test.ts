import { describe, expect, it } from "vitest";
import type { MaxConfig } from "../config/config.js";
import { resolveImageSanitizationLimits } from "./image-sanitization.js";

describe("image sanitization config", () => {
  it("defaults when no config value exists", () => {
    expect(resolveImageSanitizationLimits(undefined)).toStrictEqual({});
    expect(resolveImageSanitizationLimits({ agents: { defaults: {} } })).toStrictEqual({});
  });

  it("reads agents.defaults.imageMaxDimensionPx", () => {
    expect(
      resolveImageSanitizationLimits({
        agents: { defaults: { imageMaxDimensionPx: 1600 } },
      } satisfies MaxConfig),
    ).toEqual({ maxDimensionPx: 1600 });
  });
});
