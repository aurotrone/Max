export type {
  ChannelGroupContext,
  ChannelMessageActionName,
  ChannelMeta,
  ChannelOutboundAdapter,
  ChannelPlugin,
  HistoryEntry,
  MaxConfig,
  MaxPluginApi,
  OutboundIdentity,
  PluginRuntime,
  ReplyPayload,
} from "max/plugin-sdk/core";
export type { MaxConfig as MaxConfig } from "max/plugin-sdk/core";
export type RuntimeEnv = {
  log: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
  exit: (code: number) => void;
};
export {
  evaluateSupplementalContextVisibility,
  resolveChannelContextVisibilityMode,
} from "max/plugin-sdk/context-visibility-runtime";
export { normalizeAgentId } from "max/plugin-sdk/routing";
export { setFeishuRuntime } from "./src/runtime.js";
