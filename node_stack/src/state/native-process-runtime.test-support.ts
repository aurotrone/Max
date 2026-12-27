import { createTestEntrypoint } from "../infra/runtime-entrypoint.test-support.ts";

const entrypoint = createTestEntrypoint(import.meta.url, "state");

export const stateNativeProcessEntrypoints = {
  localOnboarding: entrypoint("local-onboarding-state.test-support"),
  agentDatabaseCrash: entrypoint("max-agent-db-crash.test-support"),
  canonicalReceipt: entrypoint("max-agent-canonical-validation-receipt.test-support"),
  agentDatabase: entrypoint("max-agent-db"),
  stateDatabase: entrypoint("max-state-db"),
  postgresStateDatabase: entrypoint("max-state-db.postgres.test-support"),
  maintenanceScope: entrypoint("max-state-db-async-lifecycle"),
  stateDatabaseCache: entrypoint("max-state-db-cache"),
  stateLease: entrypoint("max-state-lease"),
  loggingState: entrypoint("../logging/state", "logging/state.js"),
  gatewayStateOwner: entrypoint("../infra/gateway-state-owner", "infra/gateway-state-owner.js"),
  sqliteReadOnlyLocation: entrypoint(
    "../infra/sqlite-readonly-location",
    "infra/sqlite-readonly-location.js",
  ),
  nodeSqlite: entrypoint("../infra/node-sqlite", "infra/node-sqlite.js"),
} as const;
