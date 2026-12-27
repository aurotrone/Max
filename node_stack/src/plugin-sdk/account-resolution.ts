export {
  createAccountListHelpers,
  hasConfiguredAccountValue,
  listCombinedAccountIds,
  normalizeAccountId,
  normalizeE164,
  normalizeOptionalAccountId,
  resolveListedDefaultAccountId,
  resolveMergedAccountConfig,
  resolveNormalizedAccountEntry,
  resolveUserPath,
  DEFAULT_ACCOUNT_ID,
} from "./account-core.js";

export type { MaxConfig } from "../config/types.max.js";
export { resolveAccountEntry, resolveAccountKey } from "../routing/account-lookup.js";
export type { ChannelAccountKeyPolicy } from "../routing/account-lookup.js";
