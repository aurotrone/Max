import { buildManifestModelProviderConfig } from "max/plugin-sdk/provider-catalog-shared";
import type { ModelProviderConfig } from "max/plugin-sdk/provider-model-shared";
import manifest from "./max.plugin.json" with { type: "json" };

export function buildMistralProvider(): ModelProviderConfig {
  return buildManifestModelProviderConfig({
    providerId: "mistral",
    catalog: manifest.modelCatalog.providers.mistral,
  });
}
