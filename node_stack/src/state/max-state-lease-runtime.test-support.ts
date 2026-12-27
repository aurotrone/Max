import { createTestEntrypoint } from "../infra/runtime-entrypoint.test-support.ts";

const entrypoint = createTestEntrypoint(import.meta.url, "state");

export const stateLeaseProcessExitRuntimeEntrypoint = entrypoint(
  "max-state-lease-process-exit-child.test-support",
);

export const stateLeaseRetentionRuntimeEntrypoint = entrypoint(
  "max-state-lease.retention.test-support",
);

export const agentDatabaseHeldRuntimeEntrypoint = entrypoint(
  "max-agent-db-held-child.test-support",
);

export const agentDeletionRecoveryHoldPostgresRuntimeEntrypoint = entrypoint(
  "agent-deletion-recovery-hold.postgres.test-support",
);

export const cronOwnerInspectionPostgresRuntimeEntrypoint = entrypoint(
  "cron-owner-inspection.postgres.test-support",
);

export const stateLeasePostgresRuntimeEntrypoint = entrypoint(
  "max-state-lease.postgres.test-support",
);
