import type { DatabaseSync } from "node:sqlite";
import { parseDateStringTimestampMs } from "@max/normalization-core/number-coercion";
import { getNodeSqliteKysely, iterateSqliteQuerySync } from "../infra/kysely-sync.js";
import { MEETING_TRANSCRIPT_START_TIME_SCHEMA_VERSION } from "./max-state-db-contract.js";
import { ensureColumn, tableExists } from "./max-state-db-schema-helpers.js";
import type { DB } from "./max-state-db.generated.js";

export function migrateMeetingTranscriptStartTime(
  db: DatabaseSync,
  previousVersion: number,
): boolean {
  if (
    previousVersion >= MEETING_TRANSCRIPT_START_TIME_SCHEMA_VERSION ||
    !tableExists(db, "meeting_transcript_sessions")
  ) {
    return false;
  }
  let changed = ensureColumn(db, "meeting_transcript_sessions", "started_at_ms INTEGER");
  const rows = iterateSqliteQuerySync(
    db,
    getNodeSqliteKysely<DB>(db)
      .selectFrom("meeting_transcript_sessions")
      .select(["session_id", "started_at"]),
  );
  const update = db.prepare(
    "UPDATE meeting_transcript_sessions SET started_at_ms = ? WHERE session_id = ? AND started_at = ?",
  );
  for (const row of rows) {
    update.run(parseDateStringTimestampMs(row.started_at) ?? null, row.session_id, row.started_at);
    changed = true;
  }
  return changed;
}
