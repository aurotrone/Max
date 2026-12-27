import type { EngineConnection } from "../infra/sql-connection.js";
import { extractSqliteTableSchema } from "../infra/sqlite-schema-sql.js";
import type { MaxStateDatabaseOptions } from "./max-state-db-contract.js";
import { runExistingMaxStateWriteTransaction } from "./max-state-db-existing-write.js";
import type { MaxStateLeaseContext } from "./max-state-lease-context.js";
import { getMaxDatabaseMaintenanceScope } from "./max-state-maintenance-context.js";
import { MAX_STATE_SCHEMA_SQL } from "./max-state-schema.js";

const existingAgentLeaseSchema = ["schema_meta", "state_leases", "agent_database_leases"]
  .map((table) =>
    extractSqliteTableSchema(MAX_STATE_SCHEMA_SQL, table, {
      endMarker: ") STRICT;",
      errorMessage: "Existing agent lease schema is unavailable.",
    }),
  )
  .join("\n");

export function withExistingAgentLeaseWrite<T>(
  maintenance: MaxStateLeaseContext,
  options: MaxStateDatabaseOptions,
  operation: (db: EngineConnection) => T,
): T {
  return runExistingMaxStateWriteTransaction(
    ({ db }) => {
      maintenance.assertOwnedInTransaction(db);
      const result = operation(db);
      maintenance.assertOwnedInTransaction(db);
      return result;
    },
    options,
    {
      operationLabel: "agent.database.maintenance.admission",
      schemaSql: existingAgentLeaseSchema,
      integrityCheck: getMaxDatabaseMaintenanceScope()?.sqliteIntegrityCheck,
      schemaCompatibility: { allowedMissingColumns: ["agent_database_leases.provenance"] },
    },
  );
}
