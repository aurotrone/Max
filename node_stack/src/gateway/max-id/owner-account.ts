let resolver: (() => string | undefined) | undefined;

export function setMaxIdOwnerAccountResolver(next: (() => string | undefined) | undefined) {
  resolver = next;
}

export function resolveMaxIdOwnerAccount(): string | undefined {
  return resolver?.();
}

export async function resolveMaxIdOwnerProfile(): Promise<{
  profileId: string;
  updatedAt: number;
} | null> {
  const accountId = resolveMaxIdOwnerAccount();
  if (!accountId) {
    return null;
  }
  const { readMaxIdLinkedProfile } = await import("../../state/user-profile-max-id.js");
  return await readMaxIdLinkedProfile(accountId);
}
