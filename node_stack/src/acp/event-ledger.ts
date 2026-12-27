import type { MaxStateDatabaseOptions } from "../state/max-state-db.js";
import { captureMaxStateWorkerContext } from "../state/max-state-worker-context.js";
import { runMaxStateWorkerOperation } from "../state/max-state-worker-store.js";
import { createAcpPromptUpdates, type AcpEventLedger } from "./event-ledger.types.js";
import type { AcpReplayWorkerOperations } from "./event-ledger.worker-contract.js";

export type { AcpEventLedger } from "./event-ledger.types.js";

export function createSqliteAcpEventLedger(
  params: MaxStateDatabaseOptions = {},
): AcpEventLedger {
  const execute = <Key extends keyof AcpReplayWorkerOperations>(
    type: Key,
    input: AcpReplayWorkerOperations[Key]["input"],
  ): Promise<AcpReplayWorkerOperations[Key]["output"]> => {
    const context = captureMaxStateWorkerContext({ env: params.env, path: params.path });
    return runMaxStateWorkerOperation(context, (scope) => scope.execute({ type, input }));
  };
  return {
    startSession: (session) => execute("acpReplay.start", { session, now: Date.now() }),
    recordUserPrompt: ({ prompt, ...session }) =>
      execute("acpReplay.append", {
        session,
        events: createAcpPromptUpdates(prompt).map((update) => ({
          update,
          createdAt: Date.now(),
          at: Date.now(),
        })),
      }),
    recordUpdate: ({ update, ...session }) =>
      execute("acpReplay.append", {
        session,
        events: [{ update: structuredClone(update), createdAt: Date.now(), at: Date.now() }],
      }),
    markIncomplete: (session) => execute("acpReplay.incomplete", { ...session, now: Date.now() }),
    readSessionBinding: (lookup) => execute("acpReplay.binding", lookup),
    readReplay: ({ sessionId, sessionKey }) =>
      execute("acpReplay.read", { kind: "bound", sessionId, sessionKey }),
    readReplayBySessionId: ({ sessionId }) => execute("acpReplay.read", { kind: "id", sessionId }),
    readReplayBySessionKey: ({ sessionKey }) =>
      execute("acpReplay.read", { kind: "key", sessionKey }),
  };
}
