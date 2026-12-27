import type { MaxConfig } from "max/plugin-sdk/config-contracts";

type SignalChannelConfig = Exclude<NonNullable<MaxConfig["channels"]>["signal"], undefined>;

export type SignalAccountConfig = Omit<SignalChannelConfig, "accounts" | "defaultAccount">;

export type SignalTransportConfig = NonNullable<SignalChannelConfig["transport"]>;
