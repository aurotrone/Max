import type { MaxConfig } from "max/plugin-sdk/config-contracts";

export type IMessageAccountConfig = Omit<
  NonNullable<NonNullable<MaxConfig["channels"]>["imessage"]>,
  "accounts" | "defaultAccount"
>;
