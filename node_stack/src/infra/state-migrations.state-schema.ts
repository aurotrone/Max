import { existsSync } from "node:fs";
import { clearPluginMetadataLifecycleCaches } from "../plugins/plugin-metadata-lifecycle.js";
import { resolveLegacyCronDefaultStoreKey } from "../state/max-state-db-cron-identity-migration.js";
import {
  openMaxStateDatabaseForDoctor,
  prepareMaxStateDatabaseSchema,
} from "../state/max-state-db.js";
import { resolveMaxStateSqlitePath } from "../state/max-state-db.paths.js";
import { getMaxDatabaseMaintenanceScope } from "../state/max-state-maintenance-context.js";
import { SCHEMA_RECOVERY } from "./schema-migration-diagnostics.js";
import type {
  LegacyStateMigrationEndpoint,
  LegacyStateMigrationMode,
  LegacyStateMigrationStep,
} from "./state-migrations.types.js";
import { hasUpdateDoctorMigrationCapture } from "./update-doctor-migration-context.js";

export function createStateSchemaMigrationStep(params: {
  stateDir: string;
  env: NodeJS.ProcessEnv;
  mode: LegacyStateMigrationMode | "doctor-preparation";
  requiredness: LegacyStateMigrationStep["requiredness"];
  integrityCheck?: "quick" | "full";
}): LegacyStateMigrationStep {
  const stateEnv = { ...params.env, MAX_STATE_DIR: params.stateDir };
  const legacyCronDefaultStoreKey = resolveLegacyCronDefaultStoreKey(
    params.env.MAX_STATE_DIR?.trim() || params.env.MAX_CONFIG_PATH?.trim()
      ? params.env
      : stateEnv,
  );
  const database: LegacyStateMigrationEndpoint = {
    kind: "sqlite",
    path: resolveMaxStateSqlitePath(stateEnv),
  };
  return {
    id: "state-schema",
    phase: "shared",
    source: [database],
    target: [database],
    requiredness: params.requiredness,
    reversibility: "checkpoint-required",
    run: async () => {
      const result = await prepareMaxStateDatabaseSchema(
        { env: stateEnv, legacyCronDefaultStoreKey, integrityCheck: params.integrityCheck },
        params.mode,
      );
      if (result.changes.length > 0) {
        clearPluginMetadataLifecycleCaches();
      }
      if (result.warnings.length > 0) {
        return { ...result, notices: [SCHEMA_RECOVERY] };
      }
      const maintenance = getMaxDatabaseMaintenanceScope();
      if (
        maintenance?.ownsSchemaMaintenance &&
        hasUpdateDoctorMigrationCapture() &&
        existsSync(database.path)
      ) {
        await openMaxStateDatabaseForDoctor({ env: stateEnv });
        maintenance.assertAdmission();
      }
      return result;
    },
  };
}
