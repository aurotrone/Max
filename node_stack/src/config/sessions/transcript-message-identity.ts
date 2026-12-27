import { asOptionalRecord } from "@max/normalization-core/record-coerce";
import { normalizeNullableString } from "@max/normalization-core/string-coerce";

export function readMessageIdempotencyKey(message: unknown): string | null {
  return normalizeNullableString(asOptionalRecord(message)?.idempotencyKey);
}
