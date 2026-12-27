import type { PluginRuntime } from "max/plugin-sdk/core";
import { createPluginRuntimeStore } from "max/plugin-sdk/runtime-store";

const store = createPluginRuntimeStore<PluginRuntime>({
  pluginId: "x",
  errorMessage: "X runtime not initialized",
});
export const getXRuntime = store.getRuntime;
export const setXRuntime = store.setRuntime;
