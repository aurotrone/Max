import {
  resolveChannelPreviewStreamMode,
  type StreamingMode,
} from "max/plugin-sdk/channel-outbound";

export function resolveTelegramPreviewStreamMode(
  params: {
    streaming?: unknown;
  } = {},
): StreamingMode {
  return resolveChannelPreviewStreamMode(params, "progress");
}
