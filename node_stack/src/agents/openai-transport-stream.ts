import { buildOpenAICompletionsParams as buildOpenAICompletionsParamsImpl } from "@max/ai/transports";
import type { OpenAICompletionsOptions, OpenAIModeModel } from "@max/ai/transports";
import type { Context } from "../llm/types.js";
import { configureAiTransportRuntimeHost } from "./ai-transport-runtime-host.js";

export { createOpenAIResponsesTransportStreamFn } from "@max/ai/transports";

export function buildOpenAICompletionsParams(
  model: OpenAIModeModel,
  context: Context,
  options: OpenAICompletionsOptions | undefined,
): Record<string, unknown> {
  configureAiTransportRuntimeHost();
  return buildOpenAICompletionsParamsImpl(model, context, options);
}
