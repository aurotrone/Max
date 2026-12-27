import type { SessionRow } from "@max/gateway-protocol";

export type { AgentsListResult } from "@max/gateway-protocol";
export type GatewaySessionRow = SessionRow & {
  hasActiveRun?: boolean;
  abortedLastRun?: boolean;
};
