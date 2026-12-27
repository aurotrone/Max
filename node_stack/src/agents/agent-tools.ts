import { warnPluginSdkDeprecation } from "../plugins/sdk-deprecation.js";
import { assembleMaxCodingTools } from "./agent-tools.assembly.js";
import type { PluginCodingToolsOptions } from "./agent-tools.options.js";
import { prepareCodingToolAssembly } from "./agent-tools.preparation-sync.js";
import type { AnyAgentTool } from "./agent-tools.types.js";
import { resolveSessionToolListingClientCaps } from "./max-tools.client-caps.js";
import { withLegacySessionCapabilityRead } from "./subagents/spawn/subagent-session-store-legacy.js";

export {
  createMaxCodingToolsAsync,
  createMaxCodingToolsInternalAsync,
} from "./agent-tools.async.js";

/** @deprecated Use createMaxCodingToolsInternalAsync for runtime construction. */
export function createMaxCodingToolsInternal(
  ...args: Parameters<typeof assembleMaxCodingTools>
): AnyAgentTool[] {
  return withLegacySessionCapabilityRead(() => {
    const [options, ...rest] = args;
    const listingClientCaps =
      options?.listingClientCaps ?? resolveSessionToolListingClientCaps(options ?? {});
    return prepareCodingToolAssembly(
      assembleMaxCodingTools({ ...options, listingClientCaps }, ...rest),
    );
  });
}

/** @deprecated Use createMaxCodingToolsAsync to prepare policy through the worker. Supported through 2026-12-31. Removal in the first January 2027 stable release. */
export function createMaxCodingTools(options?: PluginCodingToolsOptions): AnyAgentTool[] {
  warnPluginSdkDeprecation({
    family: "tool-surface",
    method: "createMaxCodingTools",
    replacement: "await createMaxCodingToolsAsync()",
  });
  return createMaxCodingToolsInternal({
    ...options,
    unverifiedExecutionPolicy: true,
    readDelegationConfig: undefined,
    sessionEventSteerEligible: undefined,
    sessionEventSteerNarrowed: undefined,
  });
}
