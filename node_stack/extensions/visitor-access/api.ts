import type { MaxPluginApi } from "max/plugin-sdk/plugin-entry";

export {
  buildPluginConfigSchema,
  definePluginEntry,
  type AnyAgentTool,
  type MaxPluginApi,
  type MaxPluginToolContext,
  type PluginLogger,
} from "max/plugin-sdk/plugin-entry";
export type { PluginStateKeyedStore } from "max/plugin-sdk/plugin-state-runtime";
export { createPluginRuntimeStore, type PluginRuntime } from "max/plugin-sdk/runtime-store";

export type PluginGatewayAccessAuthority = NonNullable<
  ReturnType<Parameters<MaxPluginApi["registerGatewayAccessPolicy"]>[0]["authorize"]>
>;

export type VisitorGrantLifetime = Parameters<
  Extract<
    Parameters<MaxPluginApi["registerGatewayAccessPolicy"]>[0],
    { version: 2 }
  >["bindLifetime"]
>[0];

export type VisitorGrantStopOutcome = Awaited<ReturnType<VisitorGrantLifetime["terminateGrant"]>>;
