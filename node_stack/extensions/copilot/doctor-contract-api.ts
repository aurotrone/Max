import type { MaxConfig } from "max/plugin-sdk/config-contracts";

type LegacyConfigRule = {
  path: string[];
  message: string;
  match: (value: unknown) => boolean;
};

export const legacyConfigRules: LegacyConfigRule[] = [];

export function normalizeCompatibilityConfig({ cfg }: { cfg: MaxConfig }): {
  config: MaxConfig;
  changes: string[];
} {
  return { config: cfg, changes: [] };
}
