import type {
  EmbeddedRunAttemptParamsV2,
  resolveSandboxContext,
} from "max/plugin-sdk/agent-harness-runtime";
import { runWithCronCreatorAuthorityCapabilityResolver } from "max/plugin-sdk/codex-mcp-projection";
import { isCodexPairedNodeRemoteExecPlacementSandbox } from "./config.js";

type MaxCodingToolsOptions = NonNullable<
  Parameters<
    (typeof import("max/plugin-sdk/agent-harness"))["createMaxCodingToolsAsync"]
  >[0]
>;
type MaxSandboxContext = Awaited<ReturnType<typeof resolveSandboxContext>>;

export function createCodexHostToolSurface(
  params: Pick<
    EmbeddedRunAttemptParamsV2,
    "hostCapabilities" | "cronCreatorAuthorityCapability" | "runId"
  >,
  options: MaxCodingToolsOptions,
  bindingOptions: Readonly<{ cwd: string; nativeLocalExecution?: true }>,
  resolveCronCreatorToolAuthority?: Parameters<
    typeof runWithCronCreatorAuthorityCapabilityResolver
  >[0]["resolve"],
) {
  const construct = () => {
    const createToolSurfaceAsync = params.hostCapabilities.createToolSurfaceAsync;
    if (!createToolSurfaceAsync) {
      throw new Error("Codex tool construction requires a current host capability");
    }
    return createToolSurfaceAsync(options, bindingOptions);
  };
  return resolveCronCreatorToolAuthority
    ? runWithCronCreatorAuthorityCapabilityResolver({
        capability: params.cronCreatorAuthorityCapability,
        runId: params.runId,
        resolve: resolveCronCreatorToolAuthority,
        run: construct,
      })
    : construct();
}

export function resolveCodexToolConstructionPlan(
  sandbox: MaxSandboxContext | undefined,
  nativeToolSurfaceEnabled: boolean | undefined,
  requireWorkspaceOnly: boolean | undefined,
): MaxCodingToolsOptions["toolConstructionPlan"] {
  const nodeExecution =
    isCodexPairedNodeRemoteExecPlacementSandbox(sandbox) && sandbox?.backendId === "node";
  if (!nodeExecution && !requireWorkspaceOnly) {
    return undefined;
  }
  if (nodeExecution && !nativeToolSurfaceEnabled) {
    throw new Error(
      "Codex node execution requires its native exec-server tool surface; adjust the session tool policy and start a fresh attempt.",
    );
  }
  return {
    includeBaseCodingTools: !nodeExecution,
    includeShellTools: false,
    includeChannelTools: true,
    includeMaxTools: true,
    includePluginTools: true,
  };
}
