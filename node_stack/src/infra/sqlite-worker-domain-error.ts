import {
  encodeMaxStateWorkerError,
  type MaxStateWorkerErrorPayload,
} from "../state/max-state-worker-error.js";
import type { EngineConnection } from "./sql-connection.js";
import { assertTransactionUsable } from "./sqlite-transaction.js";

export function encodeSqliteWorkerDomainError(
  database: EngineConnection,
  error: unknown,
): MaxStateWorkerErrorPayload {
  assertTransactionUsable(database);
  if (!database.isOpen || database.isTransaction) {
    throw error;
  }
  const failure = encodeMaxStateWorkerError(error, { includeOrdinary: true });
  if (!failure) {
    throw error;
  }
  return failure;
}
