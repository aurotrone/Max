import type { MaxConfig } from "max/plugin-sdk/config-contracts";
import {
  resolveThreadBindingIdleTimeoutMsForChannel,
  resolveThreadBindingMaxAgeMsForChannel,
  resolveThreadBindingsEnabled,
} from "max/plugin-sdk/conversation-runtime";

export { resolveThreadBindingsEnabled };

export function resolveDiscordThreadBindingIdleTimeoutMs(params: {
  cfg: MaxConfig;
  accountId?: string;
}): number {
  return resolveThreadBindingIdleTimeoutMsForChannel({ ...params, channel: "discord" });
}

export function resolveDiscordThreadBindingMaxAgeMs(params: {
  cfg: MaxConfig;
  accountId?: string;
}): number {
  return resolveThreadBindingMaxAgeMsForChannel({ ...params, channel: "discord" });
}
