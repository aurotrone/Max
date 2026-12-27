import { describeOpenRouterProviderRuntimeContract } from "max/plugin-sdk/provider-test-contracts";

describeOpenRouterProviderRuntimeContract(() => import("./index.js"));
