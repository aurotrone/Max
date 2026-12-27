import type { StableChannelIngressIdentityParams } from "max/plugin-sdk/channel-ingress-runtime";

export const buzzIngressIdentity = {
  key: "buzz-pubkey",
  authentication: "verified",
  entryIdPrefix: "buzz-entry",
} satisfies StableChannelIngressIdentityParams;
