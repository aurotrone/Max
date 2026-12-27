import type { MaxConfig } from "../../config/types.max.js";
import type { ChannelConfigSchema } from "./types.config.js";

type ManifestChannelAccount = {
  accountId: string;
  name?: string;
  config: Record<string, unknown>;
};

export type ManifestChannelPlugin = {
  id: string;
  meta: {
    id: string;
    label: string;
    selectionLabel: string;
    detailLabel?: string;
    systemImage?: string;
    docsPath: string;
    blurb: string;
    preferOver?: readonly string[];
  };
  capabilities: { chatTypes: ["direct"] };
  commands?: {
    nativeCommandsAutoEnabled?: boolean;
    nativeSkillsAutoEnabled?: boolean;
  };
  configSchema?: ChannelConfigSchema;
  config: {
    listAccountIds: (cfg: MaxConfig) => string[];
    defaultAccountId: (cfg: MaxConfig) => string;
    resolveAccount: (cfg: MaxConfig, accountId?: string | null) => ManifestChannelAccount;
    isEnabled: (account: ManifestChannelAccount, cfg: MaxConfig) => boolean;
    isConfigured: (account: ManifestChannelAccount, cfg: MaxConfig) => boolean;
    hasConfiguredState: (params: { cfg: MaxConfig; env?: NodeJS.ProcessEnv }) => boolean;
  };
};
