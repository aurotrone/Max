import { describeGoogleProviderRuntimeContract } from "max/plugin-sdk/provider-test-contracts";

describeGoogleProviderRuntimeContract(() => import("./index.js"));
