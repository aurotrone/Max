import { StartupMaintenanceRequiredError } from "../infra/startup-maintenance-required.js";

export const LEGACY_SKILL_WORKSHOP_COLLECTION_REVIEWS_INDEX =
  "idx_skill_workshop_collection_reviews_workspace_time";

type MaxStateDatabaseSchemaMigrationRequiredKind =
  | "audit-events-v2"
  | "legacy-cron-run-logs"
  | "legacy-workshop-review-index";

export class MaxStateDatabaseSchemaMigrationRequiredError extends StartupMaintenanceRequiredError {
  constructor(
    override readonly kind: MaxStateDatabaseSchemaMigrationRequiredKind,
    readonly pathname: string,
  ) {
    super(
      kind,
      `Max state database schema migration required (${kind}) at ${pathname}; run max doctor --fix to migrate it.`,
    );
    this.name = "MaxStateDatabaseSchemaMigrationRequiredError";
  }
}

export function normalizeMaxStateSchemaReadError(error: unknown, pathname: string): unknown {
  if (
    error instanceof Error &&
    error.message.startsWith(
      `malformed database schema (${LEGACY_SKILL_WORKSHOP_COLLECTION_REVIEWS_INDEX})`,
    )
  ) {
    const required = new MaxStateDatabaseSchemaMigrationRequiredError(
      "legacy-workshop-review-index",
      pathname,
    );
    required.cause = error;
    return required;
  }
  return error;
}

export function annotateStartupStateInspectionFailure(
  failure: unknown,
  pathname: string,
  signal?: AbortSignal,
): unknown {
  if (!signal?.aborted && failure instanceof Error && !failure.message.includes(pathname)) {
    failure.message = `Max state database ${pathname} failed startup inspection: ${failure.message}`;
  }
  return failure;
}
