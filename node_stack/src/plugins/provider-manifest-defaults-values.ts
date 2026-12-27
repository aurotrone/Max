import type { ModelCatalogModel } from "@max/model-catalog-core/model-catalog-types";

export function projectModelProfileDefaultValue(
  model: ModelCatalogModel,
  defaultThinkingLevel: string,
): ModelCatalogModel {
  return { ...model, compat: { ...model.compat, defaultThinkingLevel } };
}
