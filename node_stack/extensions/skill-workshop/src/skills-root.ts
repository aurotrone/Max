import path from "node:path";
import type { MaxConfig } from "max/plugin-sdk/config-contracts";
import { resolveSkillsRoot } from "max/plugin-sdk/skill-authoring-runtime";

export function resolveWorkshopSkillsDir(config: MaxConfig, agentId: string): string {
  return resolveSkillsRoot({ config, agentId });
}

export const WORKSHOP_DRAFTS_DIR = ".drafts";

export function resolveWorkshopDraftsDir(config: MaxConfig, agentId: string): string {
  return path.join(resolveWorkshopSkillsDir(config, agentId), WORKSHOP_DRAFTS_DIR);
}
