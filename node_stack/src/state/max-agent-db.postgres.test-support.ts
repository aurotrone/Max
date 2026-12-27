import type { SQLInputValue } from "node:sqlite";
import { expect } from "vitest";
import { withEngineStoreAdmission as admit } from "../infra/database-engine/admission-scope.js";
import { openNodeSqliteDatabase } from "../infra/node-sqlite.js";

export function createDatabaseOpener(owners: Awaited<ReturnType<typeof loadOwners>>) {
  return (options: { agentId: string; path?: string }) => {
    const database = admit(() => owners.openMaxAgentDatabase(options));
    const statement = (sql: string) => database.db.prepare(sql);
    return {
      ...database,
      get: (sql: string, ...values: SQLInputValue[]) => admit(() => statement(sql).get(...values)),
      write: (sql: string, ...values: SQLInputValue[]) =>
        admit(() =>
          owners.runMaxAgentWriteTransaction(
            ({ db }) => db.prepare(sql).run(...values),
            options,
          ),
        ),
      [Symbol.dispose]: () => admit(() => owners.closeMaxAgentDatabaseByPath(database.path)),
    };
  };
}

export function expectAnchorOnly(databasePath: string) {
  using db = openNodeSqliteDatabase(databasePath, { readOnly: true });
  expect(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all()).toEqual([
    { name: "max_engine_anchor" },
  ]);
}

export async function loadOwners() {
  const [
    database,
    readonly,
    sessions,
    transcripts,
    hydration,
    outbox,
    drain,
    cleanup,
    search,
    nativeSearch,
    engine,
    transcriptStore,
    transcriptFts,
  ] = await Promise.all([
    import("./max-agent-db.js"),
    import("./max-agent-db-readonly.js"),
    import("../config/sessions/session-accessor.sqlite-entry.js"),
    import("../config/sessions/session-accessor.sqlite-transcript-write.js"),
    import("../config/sessions/session-transcript-hydration.js"),
    import("../agents/harness/context-engine-turn-outbox-store.js"),
    import("../agents/harness/context-engine-turn-outbox.js"),
    import("../test-utils/session-state-cleanup.js"),
    import("../config/sessions/session-transcript-search.js"),
    import("../config/sessions/session-transcript-search.worker.js"),
    import("./max-agent-db-engine.js"),
    import("../config/sessions/session-accessor.sqlite-transcript-store.js"),
    import("../config/sessions/session-transcript-fts.js"),
  ]);
  return {
    openMaxAgentDatabase: database.openMaxAgentDatabase,
    getMaxAgentDatabaseIfOpen: database.getMaxAgentDatabaseIfOpen,
    closeMaxAgentDatabaseByPath: database.closeMaxAgentDatabaseByPath,
    closeMaxAgentDatabaseByPathAsync: database.closeMaxAgentDatabaseByPathAsync,
    runMaxAgentWriteTransaction: database.runMaxAgentWriteTransaction,
    openMaxAgentDatabaseReadOnly: readonly.openMaxAgentDatabaseReadOnly,
    upsertSessionEntryCore: sessions.upsertSessionEntryCore,
    appendTranscriptMessage: transcripts.appendTranscriptMessage,
    prepareSessionTranscriptHydration: hydration.prepareSessionTranscriptHydration,
    openContextEngineTurnOutboxWorkerStore: outbox.openContextEngineTurnOutboxWorkerStore,
    drainContextEngineTurnOutbox: drain.drainContextEngineTurnOutbox,
    cleanupSessionStateForTest: cleanup.cleanupSessionStateForTest,
    searchSessionTranscripts: search.searchSessionTranscripts,
    searchSessionTranscriptsReadOnlySync: nativeSearch.searchSessionTranscriptsReadOnlySync,
    admitAgentEngineSearchExtensions: engine.admitAgentEngineSearchExtensions,
    openAgentEngineStore: engine.openAgentEngineStore,
    appendTranscriptEventsInTransaction: transcriptStore.appendTranscriptEventsInTransaction,
    createSessionTranscriptFtsInserter: transcriptFts.createSessionTranscriptFtsInserter,
    selectSessionTranscriptFtsRows: transcriptFts.selectSessionTranscriptFtsRows,
  };
}
