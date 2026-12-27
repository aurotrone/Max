import type { MaxConfig } from "../config/types.max.js";
import { getProcessGatewayPluginMetadataSnapshot } from "../plugins/current-plugin-metadata-state.js";

export async function refreshConfigReloadSkills(config: MaxConfig): Promise<void> {
  const { refreshSkillsDiscovery } = await import("../skills/runtime/refresh.js");
  await refreshSkillsDiscovery({
    config,
    reason: "config-change",
    pluginMetadataSnapshot: getProcessGatewayPluginMetadataSnapshot(),
  });
}
