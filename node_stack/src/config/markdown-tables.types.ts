import type { MarkdownTableMode } from "./types.base.js";
import type { MaxConfig } from "./types.max.js";

export type ResolveMarkdownTableModeParams = {
  cfg?: Partial<MaxConfig>;
  channel?: string | null;
  accountId?: string | null;
  supportsBlockTables?: boolean;
};

export type ResolveMarkdownTableMode = (
  params: ResolveMarkdownTableModeParams,
) => MarkdownTableMode;
