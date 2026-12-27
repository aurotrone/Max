import type { MaxConfig } from "../config/types.max.js";
import { prepareAgentToolSurfacePresentation } from "./tool-surface-model-plan.js";

export function createToolSurfacePresentationForTest(
  config: MaxConfig = { tools: { codeMode: false, toolSearch: false } },
) {
  return prepareAgentToolSurfacePresentation({
    config,
    toolsEnabled: true,
    isRawModelRun: false,
    forceDirectMessageTool: false,
  });
}
