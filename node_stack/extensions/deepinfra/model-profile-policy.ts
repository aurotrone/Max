import type { ProviderModelProfileClassesContext } from "max/plugin-sdk/provider-model-types";

const ANTHROPIC_CLASS = "max:deepinfra-anthropic";

export function isAnthropicModel(modelId: string): boolean {
  return modelId.toLowerCase().startsWith("anthropic/");
}

export function resolveModelProfileClasses(ctx: ProviderModelProfileClassesContext) {
  if (
    ctx.provider !== "deepinfra" ||
    ctx.runtime !== "embedded" ||
    !isAnthropicModel(ctx.modelId) ||
    ctx.classes.includes("max:gpt-5-prompt")
  ) {
    return undefined;
  }
  return ctx.classes.includes(ANTHROPIC_CLASS) ? ctx.classes : [...ctx.classes, ANTHROPIC_CLASS];
}
