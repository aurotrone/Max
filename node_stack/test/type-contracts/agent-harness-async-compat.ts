import type {
  createMaxCodingTools,
  createMaxCodingToolsAsync,
} from "max/plugin-sdk/agent-harness";
import type {
  AgentHarnessAttemptParamsV2,
  AnyAgentTool,
  EmbeddedForegroundPromptContext,
} from "max/plugin-sdk/agent-harness-runtime";
import { expectTypeOf } from "vitest";

type Host = AgentHarnessAttemptParamsV2["hostCapabilities"];
type SyncHostFactory = NonNullable<Host["createToolSurface"]>;
type AsyncHostFactory = NonNullable<Host["createToolSurfaceAsync"]>;
type PublicOptions = NonNullable<Parameters<typeof createMaxCodingTools>[0]>;
type ReleasedHostFactory = (
  options: Omit<PublicOptions, "operationalRunInstance">,
  bindingOptions?: Readonly<{ cwd?: string }>,
) => AnyAgentTool[];
expectTypeOf<SyncHostFactory>().toExtend<ReleasedHostFactory>();
expectTypeOf<ReleasedHostFactory>().toExtend<SyncHostFactory>();
expectTypeOf<Parameters<AsyncHostFactory>>().toEqualTypeOf<Parameters<SyncHostFactory>>();
expectTypeOf<ReturnType<AsyncHostFactory>>().toEqualTypeOf<Promise<AnyAgentTool[]>>();
expectTypeOf<ReturnType<typeof createMaxCodingTools>>().toEqualTypeOf<AnyAgentTool[]>();
expectTypeOf<Parameters<typeof createMaxCodingToolsAsync>>().toEqualTypeOf<
  Parameters<typeof createMaxCodingTools>
>();
expectTypeOf<ReturnType<typeof createMaxCodingToolsAsync>>().toEqualTypeOf<
  Promise<AnyAgentTool[]>
>();
expectTypeOf<EmbeddedForegroundPromptContext["toolsAllow"]>().toEqualTypeOf<string[] | undefined>();
