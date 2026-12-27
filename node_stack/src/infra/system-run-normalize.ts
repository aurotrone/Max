export { normalizeNullableString as normalizeNonEmptyString } from "@max/normalization-core/string-coerce";
export { readNonBlankString } from "@max/normalization-core/string-coerce";

export function normalizeStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}
