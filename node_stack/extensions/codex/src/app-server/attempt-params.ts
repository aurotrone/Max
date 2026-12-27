import type { EmbeddedRunAttemptParamsV3 } from "max/plugin-sdk/agent-harness-runtime";
import type { ToolGrantOptions } from "max/plugin-sdk/agent-harness-tool-runtime";

export type CodexRunAttemptParams = EmbeddedRunAttemptParamsV3 & ToolGrantOptions;
