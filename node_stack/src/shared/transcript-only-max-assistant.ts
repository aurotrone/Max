import { asOptionalRecord } from "@max/normalization-core/record-coerce";
import { MAX_TRANSCRIPT_ARTIFACT_PROVIDER } from "../../packages/agent-core/src/harness/session/transcript-model.js";
import { MODEL_FALLBACK_NOTICE_KIND } from "./model-fallback-notice.js";

export { MAX_TRANSCRIPT_ARTIFACT_PROVIDER } from "../../packages/agent-core/src/harness/session/transcript-model.js";

export const MAX_TRANSCRIPT_ARTIFACT_API = "max-transcript" as const;
export const MAX_DELIVERY_MIRROR_MODEL = "delivery-mirror" as const;
export const SUBAGENT_COMPLETION_DIRECT_DELIVERY_KIND = "subagent-completion-direct" as const;
export const AUTOMATION_RESULT_MODEL = "automation-result" as const;
export const SUBAGENT_COMPLETION_RESULT_KIND = "subagent-completion" as const;
export const CRON_DIRECT_DELIVERY_CONTEXT_KIND = "cron-direct-delivery-context" as const;
export const PLUGIN_NOTICE_KIND = "plugin-notice" as const;
const MAX_GATEWAY_INJECTED_MODEL = "gateway-injected" as const;

const TRANSCRIPT_ONLY_MAX_ASSISTANT_MODELS = new Set<string>([
  MAX_DELIVERY_MIRROR_MODEL,
  MAX_GATEWAY_INJECTED_MODEL,
]);
const MAX_DELIVERY_MIRROR_KINDS = new Set([
  "channel-final",
  "channel-final-suppressed",
  "message-tool-source-reply",
  CRON_DIRECT_DELIVERY_CONTEXT_KIND,
  SUBAGENT_COMPLETION_DIRECT_DELIVERY_KIND,
  PLUGIN_NOTICE_KIND,
  MODEL_FALLBACK_NOTICE_KIND,
]);

function isMaxDeliveryMirrorMarker(value: unknown): boolean {
  const kind = asOptionalRecord(value)?.kind;
  return typeof kind === "string" && MAX_DELIVERY_MIRROR_KINDS.has(kind);
}

export function isTranscriptOnlyMaxAssistantModel(provider: unknown, model: unknown): boolean {
  return (
    provider === MAX_TRANSCRIPT_ARTIFACT_PROVIDER &&
    typeof model === "string" &&
    TRANSCRIPT_ONLY_MAX_ASSISTANT_MODELS.has(model)
  );
}

export function isTranscriptOnlyMaxAssistantMessage(message: unknown): boolean {
  const entry = asOptionalRecord(message);
  if (entry?.role !== "assistant") {
    return false;
  }
  if (isTranscriptOnlyMaxAssistantModel(entry.provider, entry.model)) {
    return true;
  }
  return isMaxDeliveryMirrorMarker(entry.maxDeliveryMirror);
}

export const STOPPED_PARTIAL_MODEL_TAG = "[Response interrupted]";

export function isStoppedPartialMessage(message: unknown): boolean {
  return asOptionalRecord(asOptionalRecord(message)?.maxAbort)?.aborted === true;
}

export function isExcludedFromModelReplay(message: unknown): boolean {
  if (!isTranscriptOnlyMaxAssistantMessage(message)) {
    return false;
  }
  const content = asOptionalRecord(message)?.content;
  return !(
    isStoppedPartialMessage(message) &&
    Array.isArray(content) &&
    content.some((block) => {
      const text = asOptionalRecord(block)?.text;
      return typeof text === "string" && text.trim() !== "" && text !== STOPPED_PARTIAL_MODEL_TAG;
    })
  );
}

export function isMaxMessageToolMirrorAssistantMessage(message: unknown): boolean {
  const entry = asOptionalRecord(message);
  return entry?.role === "assistant" && entry.maxMessageToolMirror !== undefined;
}

export function isMaxDeliveryMirrorAssistantMessage(message: unknown): boolean {
  const entry = asOptionalRecord(message);
  return (
    entry?.role === "assistant" &&
    entry.provider === MAX_TRANSCRIPT_ARTIFACT_PROVIDER &&
    entry.model === MAX_DELIVERY_MIRROR_MODEL
  );
}

export function isMaxAutomationResultMessage(message: unknown): boolean {
  const entry = asOptionalRecord(message);
  return (
    entry?.role === "assistant" &&
    entry.provider === MAX_TRANSCRIPT_ARTIFACT_PROVIDER &&
    entry.model === AUTOMATION_RESULT_MODEL
  );
}

export function isMaxSubagentCompletionMirrorAssistantMessage(message: unknown): boolean {
  const entry = asOptionalRecord(message);
  if (
    isMaxAutomationResultMessage(entry) &&
    asOptionalRecord(entry?.maxAutomation)?.kind === SUBAGENT_COMPLETION_RESULT_KIND
  ) {
    return true;
  }
  return (
    isMaxDeliveryMirrorAssistantMessage(entry) &&
    asOptionalRecord(entry?.maxDeliveryMirror)?.kind ===
      SUBAGENT_COMPLETION_DIRECT_DELIVERY_KIND
  );
}
