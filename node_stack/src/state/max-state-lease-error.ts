import { extractErrorCode, toErrorObject } from "@max/normalization-core/error-coercion";
import {
  formatSqliteErrorCodeSuffix,
  isSqliteLockError,
} from "../infra/sqlite-error-diagnostics.js";
import { SqliteWorkerAdmissionTimeoutError } from "../infra/sqlite-worker-error.js";
import { formatStateLeaseLoss } from "../shared/state-lease-loss-format.js";
import type { StateLeaseLoss } from "../shared/state-lease-loss.js";

export function isRetryableLeaseRenewalError(error: unknown): boolean {
  return isSqliteLockError(error) || error instanceof SqliteWorkerAdmissionTimeoutError;
}

export function formatLeaseRenewalError(error: unknown): string {
  const name = toErrorObject(error, "State lease renewal failed").name;
  const code = extractErrorCode(error);
  const safeCode = code && /^[A-Za-z0-9_-]{1,64}$/u.test(code) ? code : "unknown";
  return `errorName=${/^[A-Za-z][A-Za-z0-9_.]{0,63}$/u.test(name) ? name : "unknown"}, errorCode=${safeCode}${formatSqliteErrorCodeSuffix(error)}`;
}

export type MaxStateLeaseErrorCode =
  | "MAX_STATE_LEASE_INVALID_INPUT"
  | "MAX_STATE_LEASE_HELD"
  | "MAX_STATE_LEASE_ABORTED"
  | "MAX_STATE_LEASE_LOST"
  | "MAX_STATE_LEASE_STORAGE_FAILED";

type MaxStateLeaseAcquisitionFailure =
  | { kind: "held"; holder: { owner: string; epoch: number } }
  | { kind: "store-unavailable"; reason: "sqlite-busy" | "lifecycle-busy" | "storage-error" }
  | { kind: "aborted"; reason: "caller-signal"; elapsedMs: number };

export class MaxStateLeaseError extends Error {
  readonly code: MaxStateLeaseErrorCode;
  readonly loss?: StateLeaseLoss;

  constructor(
    message: string,
    options: { code: MaxStateLeaseErrorCode; cause?: unknown; loss?: StateLeaseLoss },
  ) {
    super(message, { cause: options.cause });
    this.name = "MaxStateLeaseError";
    this.code = options.code;
    this.loss = options.loss;
  }
}

export class MaxStateLeaseAcquisitionError extends MaxStateLeaseError {
  constructor(
    label: string,
    readonly outcome: MaxStateLeaseAcquisitionFailure,
    cause?: unknown,
  ) {
    super(
      outcome.kind === "held"
        ? `${label} is held by ${outcome.holder.owner} (lease epoch ${outcome.holder.epoch})`
        : outcome.kind === "aborted"
          ? `${label} acquisition was aborted after ${outcome.elapsedMs} ms by caller signal`
          : `failed to acquire ${label}: store unavailable (${outcome.reason})`,
      {
        code:
          outcome.kind === "held"
            ? "MAX_STATE_LEASE_HELD"
            : outcome.kind === "aborted"
              ? "MAX_STATE_LEASE_ABORTED"
              : "MAX_STATE_LEASE_STORAGE_FAILED",
        cause,
      },
    );
  }
}

export function toMaxStateLeaseVerificationError(
  identity: { scope: string; key: string; leaseLabel?: string },
  error: unknown,
): MaxStateLeaseError {
  return error instanceof MaxStateLeaseError
    ? error
    : new MaxStateLeaseError(
        `failed to verify ${identity.leaseLabel ?? "state lease"} ${identity.scope}/${identity.key}`,
        { code: "MAX_STATE_LEASE_STORAGE_FAILED", cause: error },
      );
}

export function createMaxStateLeaseError(
  code: MaxStateLeaseErrorCode,
  message: string,
  cause?: unknown,
  loss?: StateLeaseLoss,
): MaxStateLeaseError {
  return new MaxStateLeaseError(message, { code, cause, loss });
}

export function createMaxStateLeaseLostError(
  identity: {
    scope: string;
    key: string;
    leaseLabel?: string;
    renewalTimer?: { dueAt?: number; lateByMs: number };
  },
  cause?: unknown,
  loss?: StateLeaseLoss,
): MaxStateLeaseError {
  const timer = identity.renewalTimer;
  const lateByMs = timer
    ? Math.max(timer.lateByMs, timer.dueAt === undefined ? 0 : Date.now() - timer.dueAt)
    : 0;
  const diagnostic =
    loss?.reason === "expired" && lateByMs > 0 ? { ...loss, renewalTimerLateByMs: lateByMs } : loss;
  return new MaxStateLeaseError(
    `${identity.leaseLabel ?? "state lease"} ${identity.scope}/${identity.key} was lost${diagnostic ? ` (${formatStateLeaseLoss(diagnostic)})` : ""}; retry the operation`,
    { code: "MAX_STATE_LEASE_LOST", cause, loss: diagnostic },
  );
}

export function createMaxStateLeaseAbortError(
  signal: AbortSignal,
  label: string,
  leaseLabel: string,
): MaxStateLeaseError {
  return createMaxStateLeaseError(
    "MAX_STATE_LEASE_ABORTED",
    `${leaseLabel} ${label} was aborted`,
    signal.reason,
  );
}

export function resolveMaxStateLeaseOperationError(
  operationError: unknown,
  settledError: unknown,
  authorityError: unknown,
): unknown {
  if (!(authorityError instanceof Error)) {
    return settledError;
  }
  if (settledError !== operationError && authorityError instanceof MaxStateLeaseError) {
    const { code, message, loss } = authorityError;
    return createMaxStateLeaseError(code, message, settledError, loss);
  }
  return authorityError;
}
