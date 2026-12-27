import { describeSglangProviderDiscoveryContract } from "max/plugin-sdk/provider-test-contracts";

describeSglangProviderDiscoveryContract({
  load: () => import("./index.js"),
});
