import { isPostgresSqlConnection } from "../infra/sql-connection.js";
import type { EngineConnection } from "../infra/sql-connection.js";
import { createSqliteSchemaEnsurer } from "../infra/sqlite-schema-ensure.js";
import { ensureStatePostgresFragment } from "./max-state-db-engine.js";
import {
  openMaxStateDatabase,
  runMaxStateWriteTransaction,
  type MaxStateDatabaseOptions,
} from "./max-state-db.js";
import { getMaxStateFeatureSchemaSql } from "./max-state-feature-schema.js";
import { withPostgresSchemaAdmissionRetry } from "./max-state-postgres-admission.js";

export function createMaxStateSchemaEnsurer(params: {
  table: string;
  additionalTables?: readonly string[];
  indexes?: readonly string[];
  endMarker?: string;
  operationLabel: string;
}): (options?: MaxStateDatabaseOptions) => void {
  const schema = getMaxStateFeatureSchemaSql(params.table, {
    endMarker: params.endMarker ?? "\n) STRICT;\n",
    errorMessage: `Canonical state schema markers are missing for ${params.table}`,
  });
  const ensure = createSqliteSchemaEnsurer(() => schema, {
    tables: [params.table, ...(params.additionalTables ?? [])],
    indexes: params.indexes,
  });
  return (options = {}) => {
    const { db } = openMaxStateDatabase(options);
    const runWrite = (install: (database: EngineConnection) => void) =>
      runMaxStateWriteTransaction(
        ({ db: txDb }) => {
          if (isPostgresSqlConnection(txDb)) {
            ensureStatePostgresFragment(txDb, params.table);
          } else {
            install(txDb);
          }
        },
        options,
        { operationLabel: params.operationLabel },
      );
    if (isPostgresSqlConnection(db)) {
      withPostgresSchemaAdmissionRetry(db, () => runWrite(ensure));
    } else {
      ensure(db, runWrite);
    }
  };
}
