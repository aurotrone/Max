import { DEFAULT_ACCOUNT_ID, normalizeAccountId } from "max/plugin-sdk/account-id";
import type { MaxConfig } from "max/plugin-sdk/config-contracts";
import type { MaxPluginApi, PluginCommandContext } from "max/plugin-sdk/plugin-entry";
import { issueTelegramMiniAppUrl, type TelegramMiniAppLaunchTickets } from "./launch-ticket.js";
import { isTelegramMiniAppOwner } from "./owner.js";
import { TELEGRAM_MINIAPP_URL_ERROR } from "./url.js";

export function registerTelegramMiniAppCommand(
  api: MaxPluginApi,
  launchTickets: TelegramMiniAppLaunchTickets,
): void {
  api.registerCommand({
    name: "controlui",
    description: "Open Max",
    channels: ["telegram"],
    acceptsArgs: true,
    requireAuth: true,
    exposeSenderIsOwner: true,
    handler: async (ctx) => {
      if (!isTelegramDirectCommand(ctx)) {
        return { text: "open this in a DM with the bot" };
      }
      const cfg = api.runtime.config.current() as MaxConfig;
      const accountId = normalizeAccountId(ctx.accountId ?? DEFAULT_ACCOUNT_ID);
      const senderId = ctx.senderId?.trim() ?? "";
      const userId = /^\d+$/.test(senderId)
        ? senderId
        : (/^telegram:(\d+)$/.exec(ctx.from?.trim() ?? "")?.[1] ?? "");
      if (!(await isTelegramMiniAppOwner({ cfg, accountId, userId }))) {
        return {
          text:
            "Restricted to the bot owner. Ask your Max administrator to add your numeric " +
            `Telegram user ID${userId ? ` (${userId})` : ""} to this bot account's allowFrom or ` +
            "commands.ownerAllowFrom, then retry /controlui. Wildcards and usernames do not grant access to Max.",
        };
      }
      const args = ctx.args?.trim();
      const portalId = /^portal\s+([a-zA-Z0-9_-]{1,128})$/.exec(args ?? "")?.[1];
      if (args && !portalId) {
        return { text: "Use /controlui or /controlui portal <id>." };
      }
      const url = await issueTelegramMiniAppUrl({
        cfg,
        issue: launchTickets.issue,
        accountId,
        userId,
        portalId,
      });
      if (!url) {
        return { text: TELEGRAM_MINIAPP_URL_ERROR };
      }
      const label = portalId ? "Open Portal" : "Open Max";
      return {
        text: `${label}.`,
        presentation: {
          blocks: [
            {
              type: "buttons",
              buttons: [{ label, webApp: { url } }],
            },
          ],
        },
      };
    },
  });
}

function isTelegramDirectCommand(ctx: PluginCommandContext): boolean {
  const from = ctx.from?.trim() ?? "";
  const sessionKey = ctx.sessionKey?.trim() ?? "";
  if (from.startsWith("telegram:group:") || sessionKey.includes(":telegram:group:")) {
    return false;
  }
  return /^telegram:\d+$/.test(from) || sessionKey.includes(":telegram:direct:");
}
