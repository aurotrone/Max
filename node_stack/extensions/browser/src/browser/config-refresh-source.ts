import type { MaxConfig } from "max/plugin-sdk/config-contracts";
import {
  readRuntimeConfig as getRuntimeConfig,
  getRuntimeConfigSourceSnapshot,
} from "max/plugin-sdk/runtime-config-snapshot";

export function loadBrowserConfigForRuntimeRefresh(): MaxConfig {
  return getRuntimeConfigSourceSnapshot() ?? getRuntimeConfig();
}
