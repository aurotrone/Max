import type { MaxConfig } from "max/plugin-sdk/config-contracts";
import { inspectSlackAccount } from "./src/account-inspect.js";

export function inspectSlackReadOnlyAccount(cfg: MaxConfig, accountId?: string | null) {
  return inspectSlackAccount({ cfg, accountId });
}
