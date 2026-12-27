import { extractErrorCode } from "@max/normalization-core/error-coercion";
import { isPromiseLike } from "@max/normalization-core/promise-like";
import { resolveGlobalSingleton } from "../shared/global-singleton.js";

export class SqliteSnapshotCleanupError extends Error {}

export class SqliteSnapshotDirectoryBusyError extends SqliteSnapshotCleanupError {
  override name = "SqliteSnapshotDirectoryBusyError";
}

export function classifyRetiredSqliteSnapshotRemovalError(
  directory: string,
  error: unknown,
): unknown {
  const code = extractErrorCode(error);
  if (
    error instanceof Error &&
    "syscall" in error &&
    (error.syscall === "rmdir" || error.syscall === "unlink") &&
    (code === "EBUSY" || code === "ENOTEMPTY")
  ) {
    return new SqliteSnapshotDirectoryBusyError(
      `SQLite retired snapshot directory removal is busy: ${directory}`,
      { cause: error },
    );
  }
  return error;
}

export class MaxStateOwnershipError extends Error {}

export class MaxStateOwnershipMetadataError extends MaxStateOwnershipError {
  constructor(
    readonly databasePath: string,
    message: string,
  ) {
    super(
      `Max shared state ownership metadata is invalid at ${databasePath}: ${message}. ` +
        "Repair it with MAX_SUPERVISOR_MODE=external max database ownership claim --manager <manager-id>.",
    );
    this.name = "MaxStateOwnershipMetadataError";
  }
}

export class MaxStateExternalOwnershipError extends MaxStateOwnershipError {
  constructor(
    readonly databasePath: string,
    readonly managerId: string,
  ) {
    super(
      `Max shared state database ${databasePath} is externally supervised by ${managerId}. ` +
        "Use that external supervisor with MAX_SUPERVISOR_MODE=external for writable operations.",
    );
    this.name = "MaxStateExternalOwnershipError";
  }
}

export const SqliteCoordinatorError = resolveGlobalSingleton(
  Symbol.for("max.sqliteCoordinatorError"),
  () =>
    class CoordinatorError extends Error {
      constructor(
        message: string,
        public override readonly cause?: unknown,
      ) {
        super(message);
        this.name = "SqliteCoordinatorError";
      }
    },
);
export type SqliteCoordinatorError = InstanceType<typeof SqliteCoordinatorError>;

export function createSqliteLifecycleAggregateError(
  errors: unknown[],
  message: string,
  cause: unknown,
): AggregateError {
  return new AggregateError(errors, message, { cause });
}

export function throwSqliteLifecycleErrors(errors: unknown[], message: string): void {
  if (errors.length === 1) {
    throw errors[0];
  }
  if (errors.length > 1) {
    throw createSqliteLifecycleAggregateError(errors, message, errors[0]);
  }
}

export function runWithSqliteCleanup<T>(
  resource: { release: () => void },
  operationLabel: string,
  operation: () => T,
): T {
  let result: T;
  try {
    result = operation();
    if (isPromiseLike(result)) {
      throw new SqliteCoordinatorError(`${operationLabel} must remain synchronous`);
    }
  } catch (operationError) {
    try {
      resource.release();
    } catch (releaseError) {
      throw createSqliteLifecycleAggregateError(
        [operationError, releaseError],
        `${operationLabel} and resource release both failed`,
        operationError,
      );
    }
    throw operationError;
  }
  try {
    resource.release();
  } catch (releaseError) {
    throw new SqliteCoordinatorError(
      `${operationLabel} completed, but releasing its resource failed`,
      releaseError,
    );
  }
  return result;
}
