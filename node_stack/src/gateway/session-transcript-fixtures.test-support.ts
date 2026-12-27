import { afterEach, beforeEach } from "vitest";
import {
  clearRuntimeConfigSnapshot,
  setRuntimeConfigSnapshot,
} from "../config/runtime-snapshot.js";
import { persistSessionTranscriptTurn } from "../config/sessions/session-accessor.js";
import { replaceTranscriptEvents } from "../config/sessions/session-accessor.sqlite-transcript-write.test-support.js";
import { waitForSessionTranscriptProjection } from "../config/sessions/session-transcript-reconcile.js";
import { openMaxAgentDatabase } from "../state/max-agent-db.js";
import { createMaxTestState } from "../test-utils/max-test-state.js";

export function transcriptMessage(
  id: string,
  parentId: string | null,
  message: Record<string, unknown>,
  fields = {},
) {
  return { type: "message", id, parentId, ...fields, message };
}

export function useTranscriptFixture(prefix: string) {
  let state: Awaited<ReturnType<typeof createMaxTestState>>;
  beforeEach(async () => {
    state = await createMaxTestState({ prefix, layout: "state-only" });
    setRuntimeConfigSnapshot({});
  });
  afterEach(async () => {
    await state.cleanup();
    clearRuntimeConfigSnapshot();
  });
  const scopeFor = (sessionId: string) => ({
    agentId: "main",
    sessionId,
    sessionKey: `agent:main:${sessionId}`,
    storePath: state.statePath("sessions.json"),
  });
  return {
    path: (...parts: string[]) => state.statePath(...parts),
    scopeFor,
    database: () =>
      openMaxAgentDatabase({
        agentId: "main",
        path: state.statePath("max-agent.sqlite"),
      }),
    async writeTranscript(this: void, sessionId: string, events: unknown[]) {
      const scope = scopeFor(sessionId);
      await replaceTranscriptEvents(scope, [
        { type: "session", version: 3, id: sessionId },
        ...events,
      ]);
      await waitForSessionTranscriptProjection(scope);
      return scope;
    },
    appendMessages: (
      scope: Parameters<typeof persistSessionTranscriptTurn>[0],
      messages: Array<{ role: string; content: unknown; display?: boolean; provenance?: unknown }>,
    ) =>
      persistSessionTranscriptTurn(scope, {
        messages: messages.map((message) => ({ message })),
        touchSessionEntry: false,
      }),
  };
}
