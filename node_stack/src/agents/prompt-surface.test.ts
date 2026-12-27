// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildMaxToolFallbackText } from "./prompt-surface.js";

describe("buildMaxToolFallbackText", () => {
  it("does not invent tool names when the structured list is unavailable", () => {
    const text = buildMaxToolFallbackText({
      surface: "max_main",
    });

    expect(text).toMatch(/\S/);
    expect(text).not.toMatch(/\b[a-z]+_[a-z_]+\b/);
  });
});
