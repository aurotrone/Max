import { MAX_EMBEDDED_CONTEXT_ENGINE_HOST } from "../../context-engine/host-compat.js";
import type { AgentHarnessV2 } from "./types.js";

export const BUILTIN_AGENT_HARNESS_METADATA: Pick<
  AgentHarnessV2,
  | "id"
  | "label"
  | "contextEngineHostCapabilities"
  | "supports"
  | "deliveryDefaults"
  | "promptProjection"
> = {
  id: "max",
  label: "Max embedded agent",
  contextEngineHostCapabilities: MAX_EMBEDDED_CONTEXT_ENGINE_HOST.capabilities,
  promptProjection: "captures",
  supports: () => ({ supported: true, priority: 0 }),
};
