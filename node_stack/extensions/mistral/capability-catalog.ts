import type { PluginCapabilityCatalogHostEntry } from "max/plugin-sdk/plugin-entry";
import { buildMistralRealtimeTranscriptionProvider } from "./realtime-transcription-provider-factory.js";

export default ((context) => ({
  realtimeTranscriptionProviders: [buildMistralRealtimeTranscriptionProvider(context)],
})) satisfies PluginCapabilityCatalogHostEntry;
