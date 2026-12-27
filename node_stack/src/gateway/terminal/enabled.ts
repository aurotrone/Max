import type { MaxConfig } from "../../config/types.max.js";

export function isTerminalConfigEnabled(config: MaxConfig | undefined): boolean {
  return config?.gateway?.terminal?.enabled !== false;
}
