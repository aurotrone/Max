import { MAX_TIMER_TIMEOUT_MS } from "@max/normalization-core/number-coercion";
import type {
  MaxStateAsyncLeaseContext,
  MaxStateLeaseContext,
  MaxStateLeasePreparedCommand,
} from "./max-state-lease-context.js";
import { MaxStateLeaseError } from "./max-state-lease-error.js";
import type { MaxStateLeaseDatabase } from "./max-state-lease-storage.js";
import type { MaxStateLeaseIdentity } from "./max-state-lease.types.js";
import type { MaxStateWorkerContext } from "./max-state-worker-context.types.js";

export type MaxStateLeaseOptions = {
  scope: string;
  key: string;
  database: MaxStateLeaseDatabase;
  leaseMs: number;
  waitMs: number;
  signal?: AbortSignal;
  prepareDatabase?: boolean;
  heartbeat?: "worker";
  processBound?: boolean;
  prepareCommand?: MaxStateLeasePreparedCommand;
  leaseLabel?: string;
  operationLabel?: string;
};

export type MaxStateLeaseInvocation<T> =
  | {
      kind: "native";
      options: MaxStateLeaseOptions;
      run: (lease: MaxStateLeaseContext, identity: MaxStateLeaseIdentity) => Promise<T>;
    }
  | {
      kind: "worker";
      options: MaxStateLeaseOptions;
      context: MaxStateWorkerContext;
      run: (
        lease: MaxStateAsyncLeaseContext,
        identity: MaxStateLeaseIdentity,
      ) => Promise<T>;
    };

const MIN_LEASE_MS = 1_000;
function invalidInput(message: string): MaxStateLeaseError {
  return new MaxStateLeaseError(message, { code: "MAX_STATE_LEASE_INVALID_INPUT" });
}

function validateDuration(value: number, label: string, minimum: number, maximum: number): number {
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw invalidInput(`${label} must be an integer between ${minimum} and ${maximum}`);
  }
  return value;
}

function validateNonEmptyString(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim() || value.includes("\0")) {
    throw invalidInput(`${label} must be a non-empty string without NUL bytes`);
  }
  return value;
}

export function validateMaxStateLeaseOptions(options: MaxStateLeaseOptions) {
  const database = options.database;
  const leaseLabel =
    options.leaseLabel === undefined
      ? "state lease"
      : validateNonEmptyString(options.leaseLabel, "state lease label");
  const operationLabel =
    options.operationLabel === undefined
      ? "state.lease"
      : validateNonEmptyString(options.operationLabel, "state lease operationLabel");
  return {
    scope: validateNonEmptyString(options.scope, `${leaseLabel} scope`),
    key: validateNonEmptyString(options.key, `${leaseLabel} key`),
    database,
    leaseMs: validateDuration(
      options.leaseMs,
      `${leaseLabel} leaseMs`,
      MIN_LEASE_MS,
      MAX_TIMER_TIMEOUT_MS,
    ),
    waitMs: validateDuration(options.waitMs, `${leaseLabel} waitMs`, 0, MAX_TIMER_TIMEOUT_MS),
    signal: options.signal,
    prepareDatabase: options.prepareDatabase === true,
    heartbeat: options.heartbeat,
    processBound: options.processBound === true,
    leaseLabel,
    operationLabel,
    prepareCommand: database.schemaPolicy === "existing" ? undefined : options.prepareCommand,
  };
}
