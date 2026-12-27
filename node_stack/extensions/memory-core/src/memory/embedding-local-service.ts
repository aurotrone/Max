import type { AcquireConfiguredProviderLocalService } from "max/plugin-sdk/embedding-providers";
import { resolveGlobalSingleton } from "max/plugin-sdk/memory-core-host-engine-foundation";

const MEMORY_LOCAL_SERVICE_HOST_IDENTITIES_KEY = Symbol.for(
  "max.memoryLocalServiceHostIdentities",
);

const LOCAL_SERVICE_HOST_IDENTITIES = resolveGlobalSingleton<{
  ids: WeakMap<AcquireConfiguredProviderLocalService, number>;
  nextId: number;
}>(MEMORY_LOCAL_SERVICE_HOST_IDENTITIES_KEY, () => ({
  ids: new WeakMap(),
  nextId: 1,
}));

export function resolveMemoryCoreLocalServiceHostIdentity(
  acquireLocalService: AcquireConfiguredProviderLocalService | undefined,
): string {
  if (!acquireLocalService) {
    return "none";
  }
  let id = LOCAL_SERVICE_HOST_IDENTITIES.ids.get(acquireLocalService);
  if (id === undefined) {
    id = LOCAL_SERVICE_HOST_IDENTITIES.nextId;
    LOCAL_SERVICE_HOST_IDENTITIES.nextId += 1;
    LOCAL_SERVICE_HOST_IDENTITIES.ids.set(acquireLocalService, id);
  }
  return String(id);
}
