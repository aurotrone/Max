import type { QaBusState } from "./bus-state.js";
import type { QaTransportAdapterFactory } from "./qa-transport-factory.js";

export function createQaCrablineTransportAdapterFactory(
  state?: QaBusState,
): QaTransportAdapterFactory {
  return {
    id: "crabline",
    matches: ({ driver }) => driver === "crabline",
    supportsModuleFlowsFor: ({ channelId, driver }) =>
      driver === "crabline" && channelId === "discord",
    async create(context) {
      if (!state) {
        throw new Error("Crabline QA transport factory requires an owning bus state");
      }
      const [
        { resolveMaxCrablineChannelDriverSelection },
        { createQaCrablineTransportDefinition },
      ] = await Promise.all([import("@max/crabline"), import("./crabline-transport.js")]);
      const selection = resolveMaxCrablineChannelDriverSelection({
        channel: context.channelId,
      });
      return await createQaCrablineTransportDefinition({
        outputDir: context.outputDir,
        transportPolicy: context.adapterOptions?.transportPolicy,
        selection,
        state,
      });
    },
  };
}
