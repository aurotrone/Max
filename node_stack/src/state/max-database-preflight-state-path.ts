import { existsSync, realpathSync } from "node:fs";
import nodePath from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { formatErrorMessage } from "../infra/errors.js";
import { openNodeSqliteDatabase, resolveImmutableSqliteFileUri } from "../infra/node-sqlite.js";
import { setSqliteBusyTimeout } from "../infra/sqlite-busy-timeout.js";
import type { SqliteSchemaIssue } from "../infra/sqlite-schema-contract.js";
import {
  createNewerSqliteSchemaVersionError,
  readSqliteUserVersion,
  readSqliteWriterAppVersion,
} from "../infra/sqlite-user-version.js";
import { configureSqliteReadOnlyPragmas } from "../infra/sqlite-wal.js";
import { describeDeferredStateSchemaPublication } from "./max-database-preflight.messages.js";
import type {
  DeferredStateSchemaPublication,
  MaxStateSchemaPreflightResult,
} from "./max-database-preflight.types.js";
import {
  MAX_SQLITE_BUSY_TIMEOUT_MS,
  MAX_STATE_SCHEMA_VERSION,
} from "./max-state-db-contract.js";
import { assertNoLegacyStateRuntimeRepair } from "./max-state-db-fast-path.js";
import { readStateSchemaContentVersion } from "./max-state-db-schema-version.js";
import {
  inspectMaxStateOwnershipFromDatabase,
  type MaxExternalStateOwnership,
} from "./max-state-ownership.js";
import { inspectCurrentStateStartupSchema } from "./max-state-schema-inspection.js";
import { readStateSchemaPublicationBlocker } from "./max-state-schema-publication.js";

export async function preflightMaxStateDatabasePath(
  databasePath: string,
): Promise<MaxStateSchemaPreflightResult> {
  const resolvedPath = nodePath.resolve(databasePath);
  const base = {
    schema: "max.state-schema-preflight.v1",
    databasePath: resolvedPath,
    targetVersion: MAX_STATE_SCHEMA_VERSION,
  } as const;
  let database: DatabaseSync | undefined;
  let foundVersion: number | null = null;
  let contentVersion: number | undefined;
  let deferredPublication: DeferredStateSchemaPublication | undefined;
  let ownership: MaxExternalStateOwnership | null = null;
  const result = (
    status: MaxStateSchemaPreflightResult["status"],
    details: { issues?: SqliteSchemaIssue[]; reason?: string; requiresWrite?: boolean } = {},
  ): MaxStateSchemaPreflightResult => ({
    ...base,
    foundVersion,
    ...(contentVersion !== undefined && contentVersion !== foundVersion ? { contentVersion } : {}),
    ...(deferredPublication ? { deferredPublication } : {}),
    ownership,
    issues: details.issues ?? [],
    status,
    requiresWrite: details.requiresWrite ?? false,
    ...(details.reason ? { reason: details.reason } : {}),
  });
  try {
    const inspectionPath = realpathSync.native(resolvedPath);
    const sidecars = ["-wal", "-shm", "-journal"].filter((suffix) =>
      existsSync(`${inspectionPath}${suffix}`),
    );
    if (sidecars.length > 0) {
      throw new Error(
        `SQLite preflight requires a consolidated snapshot with no sidecars; found ${sidecars.join(", ")}. Create a WAL-aware online backup and preflight the resulting standalone file.`,
      );
    }
    database = openNodeSqliteDatabase(resolveImmutableSqliteFileUri(inspectionPath), {
      readOnly: true,
    });
    setSqliteBusyTimeout(database, MAX_SQLITE_BUSY_TIMEOUT_MS);
    configureSqliteReadOnlyPragmas(database);
    foundVersion = readSqliteUserVersion(database);
    if (!Number.isSafeInteger(foundVersion) || foundVersion < 0) {
      throw new Error(
        `Max state database ${resolvedPath} has invalid schema version metadata.`,
      );
    }
    contentVersion =
      foundVersion > MAX_STATE_SCHEMA_VERSION
        ? foundVersion
        : readStateSchemaContentVersion(database);
    if (contentVersion > MAX_STATE_SCHEMA_VERSION) {
      try {
        ownership = inspectMaxStateOwnershipFromDatabase(database, resolvedPath);
      } catch {}
      return result("incompatible", {
        reason: createNewerSqliteSchemaVersionError(
          "Max state database",
          resolvedPath,
          contentVersion,
          MAX_STATE_SCHEMA_VERSION,
          readSqliteWriterAppVersion(database),
        ).message,
      });
    }
    ownership = inspectMaxStateOwnershipFromDatabase(database, resolvedPath);
    if (readStateSchemaContentVersion(database) < MAX_STATE_SCHEMA_VERSION) {
      return result("migration-required", { requiresWrite: true });
    }
    if (foundVersion < contentVersion) {
      deferredPublication = describeDeferredStateSchemaPublication(
        readStateSchemaPublicationBlocker(database),
        resolvedPath,
        foundVersion,
        contentVersion,
      );
    }
    const { blockingIssues, startupRepairableIssues } = inspectCurrentStateStartupSchema(
      database,
      resolvedPath,
      foundVersion,
    );
    if (blockingIssues.length > 0) {
      return result("incompatible", { issues: blockingIssues });
    }
    assertNoLegacyStateRuntimeRepair(database, resolvedPath);
    return result(startupRepairableIssues.length > 0 ? "startup-repairable" : "exact", {
      issues: startupRepairableIssues,
      requiresWrite: startupRepairableIssues.length > 0,
    });
  } catch (error) {
    return result("indeterminate", { reason: formatErrorMessage(error) });
  } finally {
    database?.close();
  }
}
