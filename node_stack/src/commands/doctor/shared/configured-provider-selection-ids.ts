import { collectConfiguredModelRefs } from "@max/model-catalog-core/configured-model-refs";
import { asNullableRecord } from "@max/normalization-core/record-coerce";
import { normalizeNullableString as normalizeId } from "@max/normalization-core/string-coerce";
import { normalizeTrimmedStringList } from "@max/normalization-core/string-normalization";
import type { MaxConfig } from "../../../config/types.max.js";

export function collectConfiguredModelProviderSelectionIds(
  cfg: MaxConfig,
): ReadonlySet<string> {
  const ids = new Set<string>();
  const add = (value: unknown) => {
    const id = normalizeId(value);
    if (id) {
      ids.add(id.toLowerCase());
    }
  };
  const addModelRef = (value: string) => {
    const slash = value.indexOf("/");
    if (slash > 0) {
      add(value.slice(0, slash));
    }
  };
  for (const profile of Object.values(asNullableRecord(cfg.auth?.profiles) ?? {})) {
    add(asNullableRecord(profile)?.provider);
  }
  for (const providerId of Object.keys(asNullableRecord(cfg.models?.providers) ?? {})) {
    add(providerId);
  }
  const modelByChannel = asNullableRecord(cfg.channels?.modelByChannel);
  for (const [providerId, channelMap] of Object.entries(modelByChannel ?? {})) {
    add(providerId);
    for (const modelRef of Object.values(asNullableRecord(channelMap) ?? {})) {
      if (typeof modelRef !== "string") {
        continue;
      }
      addModelRef(modelRef);
    }
  }
  for (const { value } of collectConfiguredModelRefs(cfg, {
    includeChannelModelOverrides: false,
  })) {
    addModelRef(value);
  }
  return ids;
}

export function collectConfiguredMediaProviderSelectionIds(
  cfg: MaxConfig,
): ReadonlySet<string> {
  const models = cfg.tools?.media?.models;
  return new Set(
    normalizeTrimmedStringList(
      Array.isArray(models) ? models.map((model) => asNullableRecord(model)?.provider) : [],
    ).map((provider) => provider.toLowerCase()),
  );
}

export function collectConfiguredProviderSelectionIds(cfg: MaxConfig): ReadonlySet<string> {
  return new Set([
    ...collectConfiguredModelProviderSelectionIds(cfg),
    ...collectConfiguredMediaProviderSelectionIds(cfg),
  ]);
}
