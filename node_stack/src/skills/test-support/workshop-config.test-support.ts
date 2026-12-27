import type { MaxConfig } from "../../config/types.max.js";
import { resolveAgentSkillsRoot } from "../loading/skill-paths.js";

export function workshopPluginConfig(
  settings: Record<string, unknown>,
  base: MaxConfig = {},
): MaxConfig {
  return {
    ...base,
    plugins: {
      ...base.plugins,
      entries: { ...base.plugins?.entries, "skill-workshop": { config: settings } },
    },
    meta: { ...base.meta, migrations: { ...base.meta?.migrations, skillWorkshopPlugin: true } },
  };
}

export function resolveWorkshopSkillsDir(
  config: MaxConfig,
  agentId: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  return resolveAgentSkillsRoot({ config, agentId, dirName: "workshop-skills", env });
}
