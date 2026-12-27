import type { StoredAuro } from "./auro-store.js";

export type MaxIdAuroOriginResolver = () => string | undefined;

let resolver: MaxIdAuroOriginResolver | undefined;
let linkResolver: MaxIdAuroOriginResolver | undefined;

export function setMaxIdLinkOriginResolver(next: MaxIdAuroOriginResolver | undefined) {
  linkResolver = next;
}

export function setMaxIdAuroOriginResolver(
  next: MaxIdAuroOriginResolver | undefined,
): void {
  resolver = next;
}

export function auroOriginOfRecord(
  record:
    | (Pick<StoredAuro, "authority" | "client_trust"> & {
        binding: { body: { hostname: string } } | null;
      })
    | undefined,
): string | undefined {
  const trust = record?.client_trust;
  if (trust) {
    const binding = trust.publicBinding;
    const accepted = trust.delivery?.accepted;
    return !record?.authority &&
      !record?.binding &&
      binding &&
      accepted &&
      !trust.pendingReset &&
      !trust.delivery?.pending &&
      accepted.checkpoint.membershipRevision === trust.revision &&
      accepted.checkpoint.bindingDigest === trust.binding.bindingDigest &&
      accepted.route.bindingDigest === trust.binding.bindingDigest
      ? `https://${binding.hostname}`
      : undefined;
  }
  const hostname = record?.authority ? record.binding?.body.hostname : undefined;
  return hostname ? `https://${hostname}` : undefined;
}

function normalizedOrigin(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }
  try {
    const origin = new URL(value.trim()).origin;
    return origin === "null" ? undefined : origin.toLowerCase();
  } catch {
    return undefined;
  }
}

export function resolveMaxIdAuroOrigin(): string | undefined {
  return normalizedOrigin(resolver?.());
}

export function resolveMaxIdLinkOrigin(): string | undefined {
  return normalizedOrigin(linkResolver?.());
}

export function isMaxIdAuroOrigin(origin: string | undefined): boolean {
  const auro = resolveMaxIdAuroOrigin();
  return auro !== undefined && normalizedOrigin(origin) === auro;
}
