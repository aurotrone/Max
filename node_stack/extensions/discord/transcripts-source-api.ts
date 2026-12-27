import type { MaxPluginApi } from "max/plugin-sdk/channel-entry-contract";
import { discordVoiceTranscriptsSourceProvider } from "./src/voice/transcripts-source.js";

export function registerDiscordTranscriptSourceProvider(api: MaxPluginApi): void {
  api.registerTranscriptSourceProvider(discordVoiceTranscriptsSourceProvider);
}
