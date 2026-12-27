import type { MaxConfig } from "./runtime-api.js";
import { inspectTelegramAccount } from "./src/account-inspect.js";

export function inspectTelegramReadOnlyAccount(cfg: MaxConfig, accountId?: string | null) {
  return inspectTelegramAccount({ cfg, accountId });
}
