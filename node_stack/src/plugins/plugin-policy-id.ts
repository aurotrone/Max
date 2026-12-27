import { normalizeOptionalLowercaseString } from "@max/normalization-core/string-coerce";

export function normalizePluginPolicyId(id: string): string {
  return normalizeOptionalLowercaseString(id) ?? "";
}
