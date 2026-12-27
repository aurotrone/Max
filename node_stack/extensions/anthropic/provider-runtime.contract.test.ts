import { describeAnthropicProviderRuntimeContract } from "max/plugin-sdk/provider-test-contracts";

describeAnthropicProviderRuntimeContract(() => import("./index.js"));
