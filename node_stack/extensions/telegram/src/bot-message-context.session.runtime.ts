import { recordInboundSession } from "max/plugin-sdk/conversation-runtime";
import { resolveInboundLastRouteSessionKey } from "max/plugin-sdk/routing";
import { resolvePinnedMainDmOwnerFromAllowlist } from "max/plugin-sdk/security-runtime";
import {
  readAmbientTranscriptWatermarkAsync,
  readSessionUpdatedAtAsync,
  resolveAmbientTranscriptWatermarkKey,
  resolveStorePath,
} from "max/plugin-sdk/session-store-runtime";

export const telegramSessionStoreRuntime = {
  readAmbientTranscriptWatermarkAsync,
  readSessionUpdatedAtAsync,
  resolveAmbientTranscriptWatermarkKey,
  resolveStorePath,
  recordInboundSession,
  resolveInboundLastRouteSessionKey,
  resolvePinnedMainDmOwnerFromAllowlist,
};
