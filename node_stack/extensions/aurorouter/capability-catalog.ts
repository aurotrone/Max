import type { PluginCapabilityCatalogEntry } from "max/plugin-sdk/plugin-entry";
import { buildAuroRouterSpeechProvider } from "./speech-provider.js";

export default ((context) => ({
  speechProviders: [buildAuroRouterSpeechProvider(context)],
})) satisfies PluginCapabilityCatalogEntry;
