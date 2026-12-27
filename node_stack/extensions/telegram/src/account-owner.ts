import type { MaxConfig } from "max/plugin-sdk/config-contracts";
import { resolveAgentRoute } from "max/plugin-sdk/routing";

export function resolveTelegramAccountOwnerAgentId(params: {
  cfg: MaxConfig;
  accountId?: string | null;
}): string {
  const { cfg, accountId } = params;
  return resolveAgentRoute({ cfg, channel: "telegram", accountId }).agentId;
}
