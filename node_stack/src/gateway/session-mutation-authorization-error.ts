import { isRecord } from "@max/normalization-core/record-coerce";
import type { ErrorShape } from "../../packages/gateway-protocol/src/index.js";
import { ErrorCodes, errorShape } from "../../packages/gateway-protocol/src/schema/error-codes.js";
import type { MaxStateDatabaseOptions } from "../state/max-state-db-contract.js";

export class SessionMutationAuthorizationChangedError extends Error {
  readonly error: ErrorShape;

  constructor(error: ErrorShape) {
    super(error.message);
    this.name = "SessionMutationAuthorizationChangedError";
    this.error = error;
  }
}

export function sessionMutationForbiddenError(
  message: string,
): SessionMutationAuthorizationChangedError {
  return new SessionMutationAuthorizationChangedError(errorShape(ErrorCodes.FORBIDDEN, message));
}

export class SessionFileWorkspaceChangedError extends SessionMutationAuthorizationChangedError {
  constructor() {
    super(errorShape(ErrorCodes.FORBIDDEN, "Session workspace changed during file access"));
  }
}

export function isSessionAccessRefreshingError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.name === "SessionMutationAuthorizationChangedError" &&
    "error" in error &&
    isRecord(error.error) &&
    error.error.code === "UNAVAILABLE" &&
    error.error.retryable === true &&
    isRecord(error.error.details) &&
    error.error.details.code === "SESSION_ACCESS_REFRESHING"
  );
}

export class SessionSharingProfileFactsChangedError extends SessionMutationAuthorizationChangedError {
  readonly readSource: () => MaxStateDatabaseOptions;

  constructor(error: ErrorShape, readSource: () => MaxStateDatabaseOptions) {
    super(error);
    this.readSource = readSource;
  }
}

export type SessionMutationTarget = {
  sessionKey: string;
  agentId?: string;
};
