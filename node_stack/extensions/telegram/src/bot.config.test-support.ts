import type { MaxConfig } from "max/plugin-sdk/config-contracts";

export type TelegramChannelConfig = NonNullable<
  NonNullable<MaxConfig["channels"]>["telegram"]
>;

export function makeTelegramConfig(
  telegram: TelegramChannelConfig,
  config: Omit<MaxConfig, "channels"> = {},
): MaxConfig {
  return {
    ...config,
    messages: {
      ...config.messages,
      inbound: { debounceMs: 0, ...config.messages?.inbound },
    },
    channels: { telegram },
  };
}

export function makeDirectTelegramConfig(
  storePath: string,
  telegramOverrides: TelegramChannelConfig = {},
): MaxConfig {
  return makeTelegramConfig(
    { dmPolicy: "open", allowFrom: ["*"], ...telegramOverrides },
    { session: { store: storePath } },
  );
}
