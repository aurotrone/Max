import type { MaxStateDatabaseOptions } from "../state/max-state-db.js";
import type { OperatorApprovalDecision } from "./operator-approval-store.types.js";

export function deviceDecision(
  id: string,
  decision: OperatorApprovalDecision,
  deviceId: string,
  nowMs: number,
  databaseOptions: MaxStateDatabaseOptions,
) {
  return {
    id,
    decision,
    resolver: { kind: "device" as const, id: deviceId },
    nowMs,
    databaseOptions,
  };
}
