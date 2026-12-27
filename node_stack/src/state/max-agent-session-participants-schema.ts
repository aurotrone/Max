import { isPostgresSqlConnection, type EngineConnection } from "../infra/sql-connection.js";
import { createSqliteSchemaEnsurer } from "../infra/sqlite-schema-ensure.js";
import { SESSION_PARTICIPANTS_TABLE } from "./max-agent-db-contract.js";
import { sessionParticipantsSchemaSql } from "./max-agent-schema-history.js";

export { sessionParticipantsSchemaSql } from "./max-agent-schema-history.js";

const ensureNativeSessionParticipantsSchema = createSqliteSchemaEnsurer(
  sessionParticipantsSchemaSql,
  { tables: [SESSION_PARTICIPANTS_TABLE] },
);

export function ensureSessionParticipantsSchema(database: EngineConnection): void {
  if (!isPostgresSqlConnection(database)) {
    ensureNativeSessionParticipantsSchema(database);
  }
}
