import { existsSync } from "node:fs";
import type { DatabaseSync } from "node:sqlite";
import { openNodeSqliteDatabase } from "../infra/node-sqlite.js";
import { readOnlyOpenWouldCreateSqliteSidecars } from "../infra/sqlite-files.js";
import { inspectSqliteIndexCorruption } from "../infra/sqlite-index-schema.js";
import {
  assertSqliteIntegrity,
  isTerminalSqliteIntegrityError,
  SqliteRepairableForeignKeyError,
  type SqliteIntegrityCheckOptions,
} from "../infra/sqlite-integrity.js";
import { hasUpdateDoctorMigrationCapture } from "../infra/update-doctor-migration-context.js";
import { isArtifactPreservingStateRead } from "./artifact-preserving-state-reads.js";
import { readMaxDatabaseQuarantineFailure } from "./max-quarantine-store.js";
import { openAuroStateDatabaseCache } from "./max-state-db-cache.js";
import { MAX_STATE_SCHEMA_VERSION } from "./max-state-db-contract.js";
import { hasDanglingSkillWorkshopCollectionReviewIndex } from "./max-state-db-doctor-schema.js";
import { isStatePostgres } from "./max-state-db-engine.js";
import { hasMaxStatePermissionDrift } from "./max-state-db-permissions.js";
import { assertCanonicalAgentDatabasesPrimaryKey } from "./max-state-db-schema-repair.js";
import { readStateSchemaContentVersion } from "./max-state-db-schema-version.js";
import { hasOrphanTaskDeliveryRows } from "./max-state-db-task-delivery-recovery-preservation.js";
import { resolveDatabasePath } from "./max-state-db.paths.js";
import { resolveSchemaMigrationIntegrityCheck } from "./schema-migration-backup-scope.js";

export function hasRecordedStateDatabaseDamage(pathname: string, env: NodeJS.ProcessEnv): boolean {
  return Boolean(
    openAuroStateDatabaseCache.getMaxStateDatabaseRecordedFailure(pathname) ||
    readMaxDatabaseQuarantineFailure("state", pathname, { env, fresh: true }),
  );
}

export function classifyStateDatabaseIntegrity(
  database: DatabaseSync,
  pathname: string,
  integrity: SqliteIntegrityCheckOptions,
): "verified" | "corrupt" | "foreign-key" {
  try {
    assertSqliteIntegrity(database, pathname, integrity);
    return "verified";
  } catch (error) {
    if (error instanceof Error && isTerminalSqliteIntegrityError(error)) {
      return "corrupt";
    }
    if (error instanceof SqliteRepairableForeignKeyError) {
      return "foreign-key";
    }
    throw error;
  }
}

export function checkMaxStateDatabaseRepairPending(options: {
  env: NodeJS.ProcessEnv;
  integrityCheck: "quick" | "full" | undefined;
}): "work" | "none" | "undecidable" {
  if (isStatePostgres() || hasUpdateDoctorMigrationCapture() || isArtifactPreservingStateRead()) {
    return "undecidable";
  }
  const pathname = resolveDatabasePath({ env: options.env });
  if (!existsSync(pathname)) {
    return "none";
  }
  if (
    hasMaxStatePermissionDrift(pathname, options.env) ||
    hasRecordedStateDatabaseDamage(pathname, options.env)
  ) {
    return "work";
  }
  if (readOnlyOpenWouldCreateSqliteSidecars(pathname)) {
    return "undecidable";
  }
  using database = openNodeSqliteDatabase(pathname, { readOnly: true });
  if (hasDanglingSkillWorkshopCollectionReviewIndex(database)) {
    return "work";
  }
  assertCanonicalAgentDatabasesPrimaryKey(database, pathname);
  const damaged =
    options.integrityCheck === "full"
      ? inspectSqliteIndexCorruption(database, pathname, {}).indexes.length > 0
      : options.integrityCheck === "quick" &&
        classifyStateDatabaseIntegrity(
          database,
          pathname,
          resolveSchemaMigrationIntegrityCheck(
            {
              kind: "state",
              foundVersion: readStateSchemaContentVersion(database),
              supportedVersion: MAX_STATE_SCHEMA_VERSION,
            },
            "quick",
          ),
        ) === "corrupt";
  return damaged || hasOrphanTaskDeliveryRows(database) ? "work" : "none";
}
