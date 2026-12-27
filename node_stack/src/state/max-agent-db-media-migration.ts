import type { DatabaseSync } from "node:sqlite";
import type { SqliteIntegrityOperation } from "../infra/sqlite-integrity.js";
import { readSqliteUserVersion } from "../infra/sqlite-user-version.js";
import { configureSqlitePreSchemaPragmas } from "../infra/sqlite-wal.js";
import { normalizeAgentId } from "../routing/session-key.js";
import {
  AGENT_MEDIA_SCHEMA_VERSION,
  type MaxAgentDatabaseOptions,
} from "./max-agent-db-contract.js";
import * as maintenanceAuthority from "./max-agent-db-lease.js";
import { agentDatabaseIntegrityBeforeMutationSteps } from "./max-agent-db-schema-admission.js";
import {
  assertExistingAgentSchemaOwner,
  readExistingAgentSchemaMeta,
} from "./max-agent-db-schema-helpers.js";
import { ensureMaxAgentSchema } from "./max-agent-db-schema.js";
import { assertSupportedAgentMigrationSchemas } from "./max-agent-db-session-migrations.js";
import { resolveMaxAgentSqlitePath } from "./max-agent-db.paths.js";
import { MAX_SQLITE_BUSY_TIMEOUT_MS } from "./max-state-db-contract.js";

export function* migrateMaxAgentDatabaseToMediaPrerequisiteSchemaSteps(
  db: DatabaseSync,
  options: MaxAgentDatabaseOptions & { integrityCheck?: "quick" | "full" },
): SqliteIntegrityOperation<void> {
  const targetVersion = AGENT_MEDIA_SCHEMA_VERSION - 1;
  const userVersion = readSqliteUserVersion(db);
  if (userVersion > targetVersion) {
    return;
  }
  const agentId = normalizeAgentId(options.agentId);
  const pathname = resolveMaxAgentSqlitePath({ ...options, agentId });
  assertExistingAgentSchemaOwner(readExistingAgentSchemaMeta(db), agentId, pathname);
  assertSupportedAgentMigrationSchemas(db, pathname, userVersion);
  if (db.location()) {
    maintenanceAuthority.invalidateMaxAgentDatabaseIntegrityBeforeMutation(pathname);
  }
  yield* agentDatabaseIntegrityBeforeMutationSteps(db, agentId, pathname, {
    integrityCheck: options.integrityCheck,
  });
  configureSqlitePreSchemaPragmas(db, {
    busyTimeoutMs: MAX_SQLITE_BUSY_TIMEOUT_MS,
  });
  ensureMaxAgentSchema(
    db,
    agentId,
    pathname,
    targetVersion,
    undefined,
    undefined,
    false,
    options.integrityCheck,
  );
}
