import type { MaxConfig } from "../../config/types.js";

export type DirectoryConfigParams = {
  cfg: MaxConfig;
  accountId?: string | null;
  query?: string | null;
  limit?: number | null;
};
