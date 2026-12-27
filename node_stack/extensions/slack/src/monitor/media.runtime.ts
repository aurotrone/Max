import { createSubsystemLogger } from "max/plugin-sdk/runtime-env";

export const slackMediaLog = createSubsystemLogger("gateway/channels/slack").child("media");
export { fetchWithRuntimeDispatcher } from "max/plugin-sdk/runtime-fetch";
export type { FetchLike } from "max/plugin-sdk/media-runtime";
export { captureChannelReadAuthority } from "max/plugin-sdk/fetch-runtime";
export {
  MediaFetchError,
  saveRemoteMedia,
  unlinkIfExists,
} from "max/plugin-sdk/media-runtime";
