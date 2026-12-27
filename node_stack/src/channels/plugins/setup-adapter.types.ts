import type { MaxConfig } from "../../config/types.max.js";
import type { ChannelAccountKeyPolicy } from "../../routing/account-lookup.js";
import type { RuntimeEnv } from "../../runtime.js";
import type { ChannelSetupInput } from "./setup-input.js";

export type ChannelSetupAdapter<Input extends { name?: string } = ChannelSetupInput> = {
  accountKeyPolicy?: ChannelAccountKeyPolicy;
  configPromotion?: "preserve-root";
  resolveAccountId?: (params: { cfg: MaxConfig; accountId?: string; input?: Input }) => string;
  prepareAccountConfigInput?: (params: {
    cfg: MaxConfig;
    accountId: string;
    input: Input;
    runtime: RuntimeEnv;
  }) => Promise<Input> | Input;
  resolveBindingAccountId?: (params: {
    cfg: MaxConfig;
    agentId: string;
    accountId?: string;
  }) => string | undefined;
  applyAccountName?: (params: {
    cfg: MaxConfig;
    accountId: string;
    name?: string;
  }) => MaxConfig;
  applyAccountConfig: (params: {
    cfg: MaxConfig;
    accountId: string;
    input: Input;
  }) => MaxConfig;
  afterAccountConfigWritten?: (params: {
    previousCfg: MaxConfig;
    cfg: MaxConfig;
    accountId: string;
    input: Input;
    runtime: RuntimeEnv;
  }) => Promise<void> | void;
  validateInput?: (params: {
    cfg: MaxConfig;
    accountId: string;
    input: Input;
  }) => string | null;
  singleAccountKeysToMove?: readonly string[];
  namedAccountPromotionKeys?: readonly string[];
  resolveSingleAccountPromotionTarget?: (params: {
    channel: Record<string, unknown>;
  }) => string | undefined;
};
