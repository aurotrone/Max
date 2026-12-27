import { StartupMaintenanceRequiredError } from "../infra/startup-maintenance-required.js";

export class MaxAgentDatabaseMediaMigrationRequiredError extends StartupMaintenanceRequiredError {
  constructor(
    readonly pathname: string,
    readonly schemaVersion: number,
  ) {
    super(
      "agent-media",
      `Max agent database ${pathname} uses schema version ${schemaVersion}; run max doctor --fix to migrate persisted media before using it.`,
    );
    this.name = "MaxAgentDatabaseMediaMigrationRequiredError";
  }
}
