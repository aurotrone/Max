import type { MaxConfig } from "max/plugin-sdk/config-contracts";
import { inspectDiscordAccount } from "./src/account-inspect.js";

export function inspectDiscordReadOnlyAccount(cfg: MaxConfig, accountId?: string | null) {
  return inspectDiscordAccount({ cfg, accountId });
}
