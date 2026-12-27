import { describeZAIProviderRuntimeContract } from "max/plugin-sdk/provider-test-contracts";

describeZAIProviderRuntimeContract(() => import("./index.js"));
