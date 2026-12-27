export {
  detectPluginInstallPathIssue,
  formatPluginInstallPathIssue,
} from "../infra/plugin-install-path-warnings.js";
export { removePluginFromConfig } from "../plugins/uninstall-config.js";
export {
  detectMaxStateDatabaseSchemaMigrations,
  repairMaxStateDatabaseSchema,
} from "../state/max-state-db.js";
export type { MaxStateDatabaseSchemaMigration } from "../state/max-state-db.js";
export { backupDoctorSqliteRepair } from "../infra/sqlite-index-recovery.js";

export { inspectDoctorModelReferences } from "../commands/doctor/shared/model-reference-inventory.js";
