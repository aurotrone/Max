import { loadMaxPlugins } from "./loader-runtime-load.js";
import type { PluginLoadOptions } from "./loader-types.js";
export { resolveCompatibleRuntimePluginRegistry } from "./active-runtime-registry.js";
export {
  clearPluginRegistryLoadCache,
  isPluginRegistryLoadInFlight,
  resolvePluginRegistryLoadCacheKey,
} from "./loader-cache.js";
export {
  resolveRuntimePluginRegistry,
  isAsyncPluginRegistryLoadBlocked,
  acquirePluginRegistryForInspection,
  loadAndActivateRootPluginRegistry,
  loadMaxPluginsAsync,
} from "./loader-runtime-load.js";

export function loadPluginRegistryHandle(options: PluginLoadOptions = {}) {
  return loadMaxPlugins({ ...options, activate: false });
}

export async function loadMaxPluginCliRegistry(options: PluginLoadOptions = {}) {
  return loadMaxPlugins({
    ...options,
    mode: "cli-metadata",
    activate: false,
  });
}

export { loadMaxPlugins };
export type { PluginLoadOptions };
