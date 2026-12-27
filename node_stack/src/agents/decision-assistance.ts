import type { MaxConfig } from "../config/types.max.js";
import { resolveDecisionModelSetting } from "./decision-model-setting.js";

export function isDecisionAssistanceEligible(config: MaxConfig, agentId: string): boolean {
  return (
    config.agents?.defaults?.experimental?.decisionAssistance === true &&
    resolveDecisionModelSetting(config, agentId) !== undefined
  );
}
