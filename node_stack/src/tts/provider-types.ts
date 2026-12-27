import type { TalkProviderConfig } from "../config/types.gateway.js";
import type { MaxConfig } from "../config/types.js";
import type { ResolvedTtsPersona, TtsModelOverrideConfig } from "../config/types.tts.js";
import type {
  SpeechProviderConfig,
  SpeechProviderId,
  SpeechProviderOverrides,
  SpeechSynthesisTarget,
} from "./tts-runtime-types.js";

export type SpeechModelOverridePolicy = {
  [Key in keyof TtsModelOverrideConfig]-?: Exclude<TtsModelOverrideConfig[Key], undefined>;
};

export type SpeechProviderConfiguredContext = {
  cfg?: MaxConfig;
  providerConfig: SpeechProviderConfig;
  timeoutMs: number;
};

export type SpeechSynthesisRequest = {
  text: string;
  cfg: MaxConfig;
  providerConfig: SpeechProviderConfig;
  target: SpeechSynthesisTarget;
  providerOverrides?: SpeechProviderOverrides;
  timeoutMs: number;
  signal?: AbortSignal;
};

export type SpeechSynthesisStreamRequest = SpeechSynthesisRequest;

export type SpeechTelephonySynthesisRequest = Omit<SpeechSynthesisRequest, "target">;

export type SpeechProviderPrepareSynthesisContext = SpeechSynthesisRequest & {
  isTalk?: boolean;
  persona?: ResolvedTtsPersona;
  personaProviderConfig?: SpeechProviderConfig;
};

export type SpeechListVoicesRequest = {
  cfg?: MaxConfig;
  providerConfig?: SpeechProviderConfig;
  apiKey?: string;
  baseUrl?: string;
  timeoutMs?: number;
};

export type SpeechProviderResolveConfigContext = {
  cfg: MaxConfig;
  rawConfig: Record<string, unknown>;
  timeoutMs: number;
};

export type SpeechDirectiveTokenParseContext = {
  key: string;
  value: string;
  policy: SpeechModelOverridePolicy;
  selectedProvider?: SpeechProviderId;
  providerConfig?: SpeechProviderConfig;
  currentOverrides?: SpeechProviderOverrides;
};

export type SpeechProviderResolveTalkConfigContext = {
  cfg: MaxConfig;
  baseTtsConfig: Record<string, unknown>;
  talkProviderConfig: TalkProviderConfig;
  timeoutMs: number;
};

export type SpeechProviderResolveTalkOverridesContext = {
  talkProviderConfig: TalkProviderConfig;
  params: Record<string, unknown>;
};
