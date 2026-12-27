import type { MaxConfig } from "../../config/types.max.js";

export type PreparedTalkSessionTarget = Readonly<{
  agentId: string;
  sessionKey: string;
  canonicalKey: string;
  storePath: string;
  assertCurrent(cfg: MaxConfig): void;
}>;
