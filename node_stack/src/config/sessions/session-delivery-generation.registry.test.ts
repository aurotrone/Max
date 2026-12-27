import { expect, it } from "vitest";
import { registerMaxAgentDatabase } from "../../state/max-agent-db-registry.js";
import { openMaxAgentDatabase } from "../../state/max-agent-db.js";
import { resolveMaxAgentSqlitePath } from "../../state/max-agent-db.paths.js";
import { withMaxTestState } from "../../test-utils/max-test-state.js";
import { replaceSessionEntrySync } from "./session-accessor.sqlite-entry.js";
import { prepareLeaseFacts } from "./session-delivery-generation.js";

it.each([
  ...(["same", "unrelated"] as const).map((change) => ({
    change,
    location: "shared",
  })),
  ...(["same", "unrelated"] as const).map((change) => ({
    change,
    location: "canonical",
  })),
])(
  "retains only unchanged $location sharing sources after a $change registry publication",
  async ({ change, location }) => {
    await withMaxTestState({ scenario: "minimal" }, async (state) => {
      const canonical = location === "canonical";
      const storePath = canonical
        ? resolveMaxAgentSqlitePath({ agentId: "main", env: state.env })
        : state.statePath("shared.sqlite");
      const registration = { agentId: "main", path: storePath, env: state.env };
      openMaxAgentDatabase(registration);
      const agentId = canonical ? "main" : "ops";
      const target = { agentId, sessionKey: `agent:${agentId}:registry-sharing` };
      replaceSessionEntrySync(
        { ...target, storePath },
        { sessionId: "registry-sharing", lifecycleRevision: "first", updatedAt: 1 },
      );
      const prepared = await prepareLeaseFacts({
        ...target,
        storePath,
        sessionId: "registry-sharing",
        lifecycleRevision: "first",
      });
      try {
        if (change === "unrelated") {
          openMaxAgentDatabase({ agentId: "neighbor", env: state.env });
        } else {
          registerMaxAgentDatabase(registration);
        }
        prepared.assertCurrent();
        expect(prepared.prepareRead()).toBeUndefined();
      } finally {
        prepared.release();
      }
    });
  },
);
