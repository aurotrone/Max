import { describeOpenAIProviderRuntimeContract } from "max/plugin-sdk/provider-test-contracts";
import manifest from "./max.plugin.json" with { type: "json" };

describeOpenAIProviderRuntimeContract(
  () => import("./index.js"),
  manifest.modelCatalog.providers.openai,
);
