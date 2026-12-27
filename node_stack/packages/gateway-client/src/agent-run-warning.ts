import type { EventFrame } from "@max/gateway-protocol";
import { asOptionalRecord } from "@max/normalization-core/record-coerce";

export function readAcceptedRunWarning(
  event: EventFrame,
  acceptedRunId?: string,
): string | undefined {
  if (event.event !== "agent" || !acceptedRunId) {
    return undefined;
  }
  const payload = asOptionalRecord(event.payload);
  if (payload?.stream !== "notice" || payload.runId !== acceptedRunId) {
    return undefined;
  }
  const data = asOptionalRecord(payload.data);
  return data?.phase === "warning" && typeof data.message === "string" ? data.message : undefined;
}
