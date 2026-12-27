import type { MaxConfig } from "../config/types.max.js";
import type {
  RealtimeTranscriptionProviderConfig,
  RealtimeTranscriptionSessionCallbacks,
} from "./provider-types.js";

export type RealtimeTranscriptionProviderResolveConfigContext = {
  cfg: MaxConfig;
  rawConfig: RealtimeTranscriptionProviderConfig;
  /** Explicit session selection. Takes precedence over saved provider aliases and defaults. */
  requestedModel?: string;
};

export type RealtimeTranscriptionProviderConfiguredContext = {
  cfg?: MaxConfig;
  providerConfig: RealtimeTranscriptionProviderConfig;
  selectedExplicitly?: boolean;
};

export type RealtimeTranscriptionSessionCreateRequest = RealtimeTranscriptionSessionCallbacks & {
  cfg?: MaxConfig;
  providerConfig: RealtimeTranscriptionProviderConfig;
};
