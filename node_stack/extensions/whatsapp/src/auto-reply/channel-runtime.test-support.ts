import type { ChannelRuntimeSurface } from "max/plugin-sdk/channel-contract";
import { buildChannelInboundEventContext } from "max/plugin-sdk/channel-inbound";
import { createPluginRuntimeMock } from "max/plugin-sdk/channel-test-helpers";

export function createWhatsAppTestChannelRuntime(): ChannelRuntimeSurface {
  return {
    runtimeContexts: createPluginRuntimeMock().channel.runtimeContexts,
    inbound: { buildContext: buildChannelInboundEventContext },
  };
}
