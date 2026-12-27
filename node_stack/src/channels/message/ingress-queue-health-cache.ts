import { resolveGlobalMap } from "../../shared/global-singleton.js";
import {
  registerMaxStateDatabaseAsyncResource,
  registerMaxStatePathCacheInvalidation,
} from "../../state/max-state-db-cache.js";
import type { MaxStateWorkerContext } from "../../state/max-state-worker-context.types.js";
import type {
  ChannelIngressFailedHealth,
  ChannelIngressPressureSnapshot,
} from "./ingress-queue-read-contract.js";

type HealthCache = {
  path: string;
  failed?: ChannelIngressFailedHealth[];
  pressure?: ChannelIngressPressureSnapshot & { readAtMs: number };
};

const caches = resolveGlobalMap<string, HealthCache>(
  Symbol.for("max.channelIngressHealth"),
  "close-and-restart",
);

registerMaxStateDatabaseAsyncResource({
  async close() {
    caches.clear();
  },
});

registerMaxStatePathCacheInvalidation(caches);

export function channelIngressHealthCache(context: MaxStateWorkerContext): HealthCache {
  const { coordinationKey, identity } = context.admission;
  let cache = caches.get(coordinationKey);
  if (!cache) {
    cache = { path: identity.canonicalPath };
    caches.set(coordinationKey, cache);
  }
  return cache;
}

export function invalidateChannelIngressHealth(context: MaxStateWorkerContext): void {
  caches.delete(context.admission.coordinationKey);
}
