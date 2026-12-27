import {
  defineBundledChannelEntry,
  loadBundledEntryExportSync,
} from "max/plugin-sdk/channel-entry-contract";
import type { MaxPluginApi } from "max/plugin-sdk/channel-entry-contract";

function registerWhatsAppAgentTools(api: MaxPluginApi): void {
  const registerTool = loadBundledEntryExportSync<(api: MaxPluginApi) => void>(
    import.meta.url,
    {
      specifier: "./agent-tools-api.js",
      exportName: "registerWhatsAppAgentTools",
    },
  );
  registerTool(api);
}

export default defineBundledChannelEntry({
  id: "whatsapp",
  name: "WhatsApp",
  description: "WhatsApp channel plugin",
  importMetaUrl: import.meta.url,
  plugin: {
    specifier: "./channel-plugin-api.js",
    exportName: "whatsappPlugin",
  },
  runtime: {
    specifier: "./runtime-setter-api.js",
    exportName: "setWhatsAppRuntime",
  },
  registerFull: registerWhatsAppAgentTools,
});
