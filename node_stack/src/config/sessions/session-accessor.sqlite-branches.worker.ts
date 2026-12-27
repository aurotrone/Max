import { runSqliteReadSnapshotSync } from "../../infra/sqlite-transaction.js";
import { readMaxAgentDatabaseIdentity } from "../../state/max-agent-db-identity.js";
import type { MaxAgentReadOnlyDatabase } from "../../state/max-agent-db-readonly-open.js";
import { withScopedMaxAgentDatabaseReadOnly } from "../../state/max-agent-db-readonly-scope.js";
import { readSessionBranchSummaries } from "./session-accessor.sqlite-branch-summaries.js";
import type {
  SessionBranchSummaryReadRequest,
  SessionBranchSummaryReadResult,
} from "./session-accessor.sqlite-branches.js";
import { readSessionEntryIdentity } from "./session-accessor.sqlite-entry-read.js";
import { readSessionTranscriptHotWatermark } from "./session-accessor.sqlite-transcript-watermark-read.js";

export function readSessionBranchSnapshot(
  database: MaxAgentReadOnlyDatabase,
  request: Pick<SessionBranchSummaryReadRequest, "sessionKey" | "previous">,
): SessionBranchSummaryReadResult {
  return runSqliteReadSnapshotSync<SessionBranchSummaryReadResult>(
    database.db,
    () => {
      const databaseIdentity = readMaxAgentDatabaseIdentity(database).identity;
      const entry = readSessionEntryIdentity(database, request.sessionKey);
      if (!entry?.sessionId) {
        return { status: "missing-session" };
      }
      const watermark = readSessionTranscriptHotWatermark(database, entry.sessionId, {
        requireHot: true,
      });
      const previous = request.previous;
      const cached =
        previous?.source?.sessionId === entry.sessionId &&
        previous.source.databaseIdentity === databaseIdentity &&
        previous.generation === watermark.generation &&
        previous.maxSeq !== null &&
        watermark.maxSeq !== null &&
        previous.maxSeq <= watermark.maxSeq
          ? previous
          : undefined;
      const summaries =
        cached?.maxSeq === watermark.maxSeq
          ? cached
          : readSessionBranchSummaries(database, entry.sessionId, cached);
      return {
        status: "ok",
        source: { sessionId: entry.sessionId, databaseIdentity },
        ...watermark,
        appendSafe: summaries.appendSafe,
        branches: summaries.branches,
      };
    },
    { operationLabel: "session branch summaries read" },
  );
}

export function readSessionBranchSummariesInWorker(
  request: SessionBranchSummaryReadRequest,
): SessionBranchSummaryReadResult {
  const result = withScopedMaxAgentDatabaseReadOnly(
    (database) => readSessionBranchSnapshot(database, request),
    request.database,
  );
  return result.found ? result.value : { status: "missing-session" };
}
