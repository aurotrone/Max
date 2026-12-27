export { readStringParam } from "max/plugin-sdk/channel-actions";
export type { MaxConfig } from "max/plugin-sdk/config-contracts";

export { resolveReactionMessageId } from "max/plugin-sdk/channel-actions";
export { handleWhatsAppAction } from "./action-runtime.js";
export { resolveAuthorizedWhatsAppOutboundTarget } from "./action-runtime-target-auth.js";
export { resolveWhatsAppAccount, resolveWhatsAppMediaMaxBytes } from "./accounts.js";
export { isWhatsAppGroupJid, normalizeWhatsAppTarget } from "./normalize-target.js";
export { sendMessageWhatsApp } from "./send.js";
