import { openMaxAgentDatabase } from "../../state/max-agent-db.js";
import { withMaxTestState } from "../../test-utils/max-test-state.js";
import type { MaxTestState } from "../../test-utils/max-test-state.js";

export function transcriptScope(env: NodeJS.ProcessEnv, sessionId: string, storePath: string) {
  return { agentId: "main", env, sessionId, sessionKey: `agent:main:${sessionId}`, storePath };
}

export function withTranscriptDatabase<T>(
  sessionId: string,
  run: (fixture: {
    state: MaxTestState;
    database: ReturnType<typeof openMaxAgentDatabase>;
    scope: ReturnType<typeof transcriptScope>;
  }) => Promise<T>,
) {
  return withMaxTestState({ scenario: "minimal" }, (state) => {
    const database = openMaxAgentDatabase({ agentId: "main", env: state.env });
    return run({ state, database, scope: transcriptScope(state.env, sessionId, database.path) });
  });
}
