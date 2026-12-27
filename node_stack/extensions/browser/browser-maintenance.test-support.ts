import { createPluginStateKeyedStoreForTests } from "max/plugin-sdk/plugin-state-test-runtime";
import { setRuntimeConfigSnapshot } from "max/plugin-sdk/runtime-config-snapshot";
import type { MaxTestState } from "max/plugin-sdk/test-state";

export async function setupMaintenance(state: MaxTestState, cdpUrl: string) {
  const remote = { driver: "existing-session" as const, cdpUrl };
  const config = { browser: { profiles: { remote } } };
  await state.writeConfig(config);
  setRuntimeConfigSnapshot(config);
  const { initializeBrowserSessionTabStore, getBrowserSessionTabStore } =
    await import("./src/browser/session-tab-store.js");
  initializeBrowserSessionTabStore({
    state: {
      openKeyedStore: (options) => createPluginStateKeyedStoreForTests("browser", options),
    },
  });
  return { config, store: getBrowserSessionTabStore() };
}
