import type { DatabaseSync } from "node:sqlite";
import { MAX_AGENT_SCHEMA_VERSION } from "../../state/max-agent-db-contract.js";
import { readExistingAgentSchemaMeta } from "../../state/max-agent-db-schema-helpers.js";
import { agentReaderFloor } from "../../state/max-schema-versions.js";
import { ensureColumn } from "../../state/max-state-db-schema-helpers.js";
import type { PortEndpoint } from "./port-types.js";
import { pgSearchName } from "./postgres-search-schema.js";

export async function readAgentPortMinReader(source: PortEndpoint): Promise<number> {
  const recorded =
    source.engine === "sqlite"
      ? readExistingAgentSchemaMeta(source.db)?.minReader
      : (
          await source.db.query<{ metadata: { min_reader?: number | null } }>(
            `SELECT to_jsonb(meta) AS metadata
             FROM ${pgSearchName(source.namespace)}.max_schema_meta AS meta WHERE store = 'agent'`,
          )
        ).rows[0]?.metadata.min_reader;
  return agentReaderFloor(
    { version: MAX_AGENT_SCHEMA_VERSION, minReader: recorded ?? undefined },
    MAX_AGENT_SCHEMA_VERSION,
  );
}

export function writeAgentSqliteMinReader(db: DatabaseSync, minReader: number): void {
  ensureColumn(db, "schema_meta", "min_reader INTEGER");
  // sqlite-allow-raw: the floor column is outside the copied descriptor columns.
  db.prepare("UPDATE schema_meta SET min_reader = ? WHERE meta_key = 'primary'").run(minReader);
}
