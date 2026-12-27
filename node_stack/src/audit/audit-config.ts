import type { MaxConfig } from "../config/types.max.js";

export type AuditMessageMode = "off" | "direct" | "all";

export function isAuditLedgerEnabled(cfg: MaxConfig | undefined): boolean {
  return cfg?.logging?.audit?.enabled !== false;
}

export function isExecutionIdentityCollectionEnabled(cfg: MaxConfig | undefined): boolean {
  return isAuditLedgerEnabled(cfg) && cfg?.logging?.audit?.executionIdentity === true;
}

export function resolveAuditMessageMode(cfg: MaxConfig | undefined): AuditMessageMode {
  return cfg?.logging?.audit?.messages ?? "off";
}
