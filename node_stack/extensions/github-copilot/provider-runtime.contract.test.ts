import { describeGithubCopilotProviderRuntimeContract } from "max/plugin-sdk/provider-test-contracts";
import manifest from "./max.plugin.json" with { type: "json" };

describeGithubCopilotProviderRuntimeContract(
  () => import("./index.js"),
  manifest.modelCatalog.providers["github-copilot"],
);
