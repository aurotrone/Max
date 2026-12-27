import type { MaxConfig } from "max/plugin-sdk/config-contracts";

export type WhatsAppAccountConfig = NonNullable<
  NonNullable<NonNullable<MaxConfig["channels"]>["whatsapp"]>["accounts"]
>[string];
