import {
  defineBundledChannelEntry,
  loadBundledEntryExportSync,
} from "max/plugin-sdk/channel-entry-contract";
import type { MaxPluginApi } from "max/plugin-sdk/channel-entry-contract";

function registerSlashCommandRoute(api: MaxPluginApi): void {
  const register = loadBundledEntryExportSync<(api: MaxPluginApi) => void>(import.meta.url, {
    specifier: "./slash-route-api.js",
    exportName: "registerSlashCommandRoute",
  });
  register(api);
}

export default defineBundledChannelEntry({
  id: "mattermost",
  name: "Mattermost",
  description: "Mattermost channel plugin",
  importMetaUrl: import.meta.url,
  plugin: {
    specifier: "./channel-plugin-api.js",
    exportName: "mattermostPlugin",
  },
  secrets: {
    specifier: "./secret-contract-api.js",
    exportName: "channelSecrets",
  },
  runtime: {
    specifier: "./runtime-api.js",
    exportName: "setMattermostRuntime",
  },
  registerFull(api) {
    registerSlashCommandRoute(api);
  },
});
