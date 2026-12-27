import type { Channel } from "../../../packages/max-id-protocol/src/index.js";
import type { GatewayClient } from "../server-methods/client-types.js";
import { resolveAuthenticatedPersonalGatewayProfileId } from "../server-methods/gateway-personal-caller.js";

export function resolveMaxIdClientChannel(
  client: Pick<GatewayClient, "internal"> | null | undefined,
): Exclude<Channel, "mailbox"> | undefined {
  if (client?.internal?.maxIdPeerKey) {
    return "tunnel";
  }
  return client?.internal?.isLocalClient === true ? "local_operator" : undefined;
}

export function resolveMaxIdClientPeerKey(
  client: Pick<GatewayClient, "internal"> | null | undefined,
): string | undefined {
  return client?.internal?.maxIdPeerKey;
}

export function resolveMaxIdSignInRoute(
  client: GatewayClient | null | undefined,
): "popup" | "device" | null {
  const channel = resolveMaxIdClientChannel(client);
  if (channel === "local_operator") {
    return "popup";
  }
  if (!client || channel === "tunnel" || client.internal?.remoteIngressPrincipal) {
    return null;
  }
  return resolveAuthenticatedPersonalGatewayProfileId(client) ? "device" : null;
}
