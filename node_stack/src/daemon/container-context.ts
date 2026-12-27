import { normalizeOptionalString } from "@max/normalization-core/string-coerce";

export function resolveDaemonContainerContext(
  env: Record<string, string | undefined> = process.env,
): string | null {
  return (
    normalizeOptionalString(env.MAX_CONTAINER_HINT) ||
    normalizeOptionalString(env.MAX_CONTAINER) ||
    null
  );
}
