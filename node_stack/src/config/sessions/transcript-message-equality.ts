import { isDeepStrictEqual } from "node:util";
import { isRecord } from "@max/normalization-core/record-coerce";
import {
  isMaxDeliveryMirrorAssistantMessage,
  MAX_TRANSCRIPT_ARTIFACT_API,
} from "../../shared/transcript-only-max-assistant.js";

export function messagesMatchForIdempotentReplay(stored: unknown, candidate: unknown): boolean {
  const storedDelivery = isRecord(stored) ? stored.maxDelivery : undefined;
  const legacyMediaMirror =
    isRecord(stored) &&
    isMaxDeliveryMirrorAssistantMessage(stored) &&
    (stored.api === MAX_TRANSCRIPT_ARTIFACT_API || stored.api === "openai-responses") &&
    (storedDelivery === undefined ||
      (isRecord(storedDelivery) && !Object.hasOwn(storedDelivery, "mediaUrls")));
  const serializedShape = (message: unknown, projectLegacyMedia = false): unknown => {
    if (!isRecord(message)) {
      return message;
    }
    const { timestamp: _timestamp, ...stable } = message;
    if (
      projectLegacyMedia &&
      isRecord(stable.maxDelivery) &&
      Array.isArray(stable.maxDelivery.mediaUrls) &&
      stable.maxDelivery.mediaUrls.every((url) => typeof url === "string")
    ) {
      const { mediaUrls: _mediaUrls, ...delivery } = stable.maxDelivery;
      if (storedDelivery === undefined && Object.keys(delivery).length === 0) {
        delete stable.maxDelivery;
      } else {
        stable.maxDelivery = delivery;
      }
    }
    const serialized = JSON.stringify(stable);
    return serialized === undefined ? undefined : JSON.parse(serialized);
  };
  return isDeepStrictEqual(serializedShape(stored), serializedShape(candidate, legacyMediaMirror));
}
