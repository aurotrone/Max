import type { AuthorityEvent } from "../../../packages/max-id-protocol/src/index.js";
import type { GatewayMaxIdConfig } from "../../config/types.gateway.js";
import type { MaxIdAuthority } from "./authority.js";
import type { DiscoveryClient } from "./discovery-client.js";
import type { createServiceGatewayKey } from "./service-gateway-key.js";

type NoticeEvent = Extract<AuthorityEvent, { type: "notify_owners" }>;

type NoticeLogger = { info: (message: string) => void; warn: (message: string) => void };

export async function discoveryNoticeTarget(params: {
  config: GatewayMaxIdConfig | undefined;
  getAuthority: () => Promise<MaxIdAuthority>;
  gatewayKey: Pick<ReturnType<typeof createServiceGatewayKey>, "tryLoad">;
  signal: AbortSignal;
}) {
  const { config, signal } = params;
  const record = (await params.getAuthority()).current();
  if (!config?.discoveryUrl || !record?.discovery.owner_account_id) {
    return undefined;
  }
  const { createDiscoveryClient } = await import("./discovery-client.js");
  const key = await params.gatewayKey.tryLoad();
  if (signal.aborted || !key.ok) {
    return undefined;
  }
  return {
    auroId: record.auro_id,
    client: createDiscoveryClient({ baseUrl: config.discoveryUrl, signer: key.signer, signal }),
  };
}

export async function sendOwnerNotices(params: {
  events: readonly AuthorityEvent[];
  target: () => Promise<
    { auroId: string; client: Pick<DiscoveryClient, "sendOwnerNotice"> } | undefined
  >;
  log: NoticeLogger;
}): Promise<void> {
  const notices = params.events.filter(
    (event): event is NoticeEvent => event.type === "notify_owners",
  );
  if (notices.length === 0) {
    return;
  }
  const target = await params.target();
  for (const notice of notices) {
    if (!target) {
      params.log.info(
        `max-id: owner notice ${notice.event} not mailed (not registered with Discovery)`,
      );
      continue;
    }
    try {
      await target.client.sendOwnerNotice(target.auroId, {
        kind: "notice",
        event: notice.event,
        ref: notice.ref,
      });
      params.log.info(`max-id: mailed owner notice ${notice.event}`);
    } catch (error) {
      params.log.warn(
        `max-id: could not mail owner notice ${notice.event}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
