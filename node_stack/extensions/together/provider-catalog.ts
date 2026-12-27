import { buildManifestModelProviderConfig } from "max/plugin-sdk/provider-catalog-shared";
import type { ModelProviderConfig } from "max/plugin-sdk/provider-model-shared";
import manifest from "./max.plugin.json" with { type: "json" };

export function buildTogetherProvider(): ModelProviderConfig {
  return buildManifestModelProviderConfig({
    providerId: "together",
    catalog: manifest.modelCatalog.providers.together,
  });
}
