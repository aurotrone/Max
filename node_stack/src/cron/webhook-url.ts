import { isHttpUrl } from "@max/net-policy/url-protocol";
import { normalizeOptionalString } from "@max/normalization-core/string-coerce";

export function normalizeHttpWebhookUrl(value: unknown): string | null {
  const trimmed = normalizeOptionalString(value);
  if (!trimmed) {
    return null;
  }
  const parsed = URL.parse(trimmed);
  return parsed && isHttpUrl(parsed) && !parsed.username && !parsed.password ? trimmed : null;
}
