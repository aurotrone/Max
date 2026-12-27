import type { StreamFn } from "max/plugin-sdk/agent-core";
import type { ProviderWrapStreamFnContext } from "max/plugin-sdk/plugin-entry";
import { buildProviderStreamFamilyHooks } from "max/plugin-sdk/provider-stream-family";

const responses = buildProviderStreamFamilyHooks("opencode-responses");

export function wrapOpencodeProviderStream(ctx: ProviderWrapStreamFnContext): StreamFn {
  return responses.wrapStreamFn!(ctx)!;
}
