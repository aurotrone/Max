import type { MaxPluginApi } from "max/plugin-sdk/channel-entry-contract";
import { createLazyRuntimeModule } from "max/plugin-sdk/lazy-runtime";

const loadDiscordSubagentHooksModule = createLazyRuntimeModule(
  () => import("./src/subagent-hooks.js"),
);
export function registerDiscordSubagentHooks(api: MaxPluginApi): void {
  api.on("subagent_ended", async (event) => {
    const { handleDiscordSubagentEnded } = await loadDiscordSubagentHooksModule();
    await handleDiscordSubagentEnded(event);
  });
  api.on("subagent_delivery_target", async (event) => {
    const { handleDiscordSubagentDeliveryTargetAsync } = await loadDiscordSubagentHooksModule();
    return await handleDiscordSubagentDeliveryTargetAsync(event);
  });
}
