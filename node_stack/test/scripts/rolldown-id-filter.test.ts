import { describe, expect, it } from "vitest";
import { directoryIdFilter, exactIdFilter } from "../../scripts/lib/rolldown-id-filter.mts";

describe("rolldown id filters", () => {
  it("matches normalized Windows ids exactly and escapes regex characters", () => {
    const exact = exactIdFilter("C:\\max\\src\\state\\schema+.ts").id;
    expect(exact.test("C:/max/src/state/schema+.ts")).toBe(true);
    expect(exact.test("C:/max/src/state/schema+.tsx")).toBe(false);
    expect(exact.test("C:/max/src/state/schemaa.ts")).toBe(false);

    const directory = directoryIdFilter("C:\\max\\src\\assets", /[^/]+\.png/u).id;
    expect(directory.test("C:/max/src/assets/icon.png")).toBe(true);
    expect(directory.test("C:/max/src/assets/nested/icon.png")).toBe(false);
  });
});
