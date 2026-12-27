import { describe, expect, it } from "vitest";
import { resolveSessionStorePathCore } from "../config/sessions/paths.js";
import type { MaxConfig } from "../config/types.max.js";
import { createActivitySummaryStorePaths } from "./session-activity-summary-state.js";

describe("activity summary store paths", () => {
  it("follows a store relocated by in-place config mutation", () => {
    const cfg: MaxConfig = { session: { store: "/tmp/first/max-agent.sqlite" } };
    const storePathFor = createActivitySummaryStorePaths(() => cfg);
    expect(storePathFor("main")).toBe(
      resolveSessionStorePathCore(cfg.session?.store, { agentId: "main" }),
    );

    cfg.session = { store: "/tmp/second/max-agent.sqlite" };
    expect(storePathFor("main")).toBe(
      resolveSessionStorePathCore(cfg.session.store, { agentId: "main" }),
    );
  });
});
