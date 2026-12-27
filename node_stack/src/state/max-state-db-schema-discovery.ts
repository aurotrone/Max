import { existsSync } from "node:fs";
import { isPostgresSqlConnection } from "../infra/sql-connection.js";
import { openSqliteReadOnlyDatabase } from "../infra/sqlite-snapshot-source.js";
import { hasUpdateDoctorMigrationCapture } from "../infra/update-doctor-migration-context.js";
import type {
  MaxStateDatabaseOptions,
  MaxStateDatabaseSchemaMigration,
} from "./max-state-db-contract.js";
import { isStatePostgres } from "./max-state-db-engine.js";
import {
  withExistingMaxStateDatabaseArtifactPreservingReadOnly,
  withExistingMaxStateDatabaseArtifactPreservingReadOnlyAsync,
} from "./max-state-db-readonly.js";
import { detectMaxStateDatabaseSchemaMigrationsFromDatabase } from "./max-state-db-schema-repair.js";
import { resolveDatabasePath } from "./max-state-db.paths.js";

export async function detectMaxStateDatabaseSchemaMigrationsAsync(
  options: MaxStateDatabaseOptions = {},
): Promise<MaxStateDatabaseSchemaMigration[]> {
  const pathname = resolveDatabasePath(options);
  return (
    (await withExistingMaxStateDatabaseArtifactPreservingReadOnlyAsync(
      ({ db }) =>
        isPostgresSqlConnection(db)
          ? []
          : detectMaxStateDatabaseSchemaMigrationsFromDatabase(db, pathname),
      { ...options, path: pathname },
    )) ?? []
  );
}

export function detectMaxStateDatabaseSchemaMigrations(
  options: MaxStateDatabaseOptions = {},
  behavior: { artifactPreservingReadOnly?: boolean } = {},
): MaxStateDatabaseSchemaMigration[] {
  const pathname = resolveDatabasePath(options);
  if (!existsSync(pathname)) {
    return [];
  }
  if (
    isStatePostgres() ||
    behavior.artifactPreservingReadOnly ||
    hasUpdateDoctorMigrationCapture()
  ) {
    return (
      withExistingMaxStateDatabaseArtifactPreservingReadOnly(
        ({ db }) => {
          if (isPostgresSqlConnection(db)) {
            return [];
          }
          return detectMaxStateDatabaseSchemaMigrationsFromDatabase(db, pathname);
        },
        { ...options, path: pathname },
      ) ?? []
    );
  }
  const db = openSqliteReadOnlyDatabase(pathname, { readOnly: true });
  try {
    return detectMaxStateDatabaseSchemaMigrationsFromDatabase(db, pathname);
  } finally {
    db.close();
  }
}
