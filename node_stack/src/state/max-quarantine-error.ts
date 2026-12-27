import { resolveGlobalSingleton } from "../shared/global-singleton.js";

export type MaxDatabaseKind = "agent" | "state";
export type MaxDatabaseQuarantine = {
  kind: MaxDatabaseKind;
  quarantinedAt: number;
  reason: string;
};

export const DATABASE_QUARANTINE_READ_CLEANUP_ERROR_NAME = "MaxQuarantineReadCleanupError";

export const MaxQuarantineReadCleanupError = resolveGlobalSingleton(
  Symbol.for("max.quarantineReadCleanupError"),
  () =>
    class QuarantineReadCleanupError extends AggregateError {
      constructor(
        errors: unknown[],
        readonly quarantine?: MaxDatabaseQuarantine,
      ) {
        super(errors, "Max quarantine reader cleanup failed.", { cause: errors[0] });
        this.name = DATABASE_QUARANTINE_READ_CLEANUP_ERROR_NAME;
      }
    },
);
export type MaxQuarantineReadCleanupError = InstanceType<
  typeof MaxQuarantineReadCleanupError
>;
