import type { MaxConfig } from "./types.max.js";

export const runtimeConfigPublication: {
  current?: { config: MaxConfig; revision: object };
} = {};
