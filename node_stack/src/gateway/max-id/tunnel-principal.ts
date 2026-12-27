import type {
  MemberRole,
  NodeDescription,
} from "../../../packages/max-id-protocol/src/statements/types.js";
import type { GatewayOperatorRoleDefinition } from "../../config/types.gateway.js";
import { freezeJsonSnapshot } from "../../shared/immutable-data.js";
import { notifyListeners, registerListener } from "../../shared/listeners.js";
import { OperatorRefusalError } from "../operator-refusal.js";
import { sameScheduleLineage, type GenerationLineage } from "./schedule-lineage.js";

type Listing = { auroId: string; rootPub: string; listedSeq: number; ownerDevice?: string };
type ClientAuthority = Listing | (GenerationLineage & { grantId: string });

export type MaxIdTunnelPrincipal =
  | { kind: "owner"; peerKey: string; authority?: ClientAuthority }
  | { kind: "node"; peerKey: string; authority?: ClientAuthority }
  | {
      kind: "member";
      peerKey: string;
      accountId: string;
      role: MemberRole;
      authority?: ClientAuthority;
    };

export function sameAuthority(a: ClientAuthority, b: ClientAuthority) {
  if (!sameScheduleLineage(a, b)) {
    return false;
  }
  if ("v" in a || "v" in b) {
    return "v" in a && "v" in b && a.grantId === b.grantId;
  }
  return a.listedSeq === b.listedSeq && a.ownerDevice === b.ownerDevice;
}

export type MaxIdTunnelPrincipalResolver = (
  peerKey: string,
) => Promise<MaxIdTunnelPrincipal | undefined>;

export type MaxIdTunnelPrincipalLookup = (
  peerKey: string,
) => MaxIdTunnelPrincipal | undefined;

let resolver: MaxIdTunnelPrincipalResolver | undefined;
export type ScheduledOwnerLookup = (
  peerKey: string,
  recorded: MaxIdTunnelPrincipal,
) => (GenerationLineage & { grantId: string }) | undefined | null;
let scheduledOwner: ScheduledOwnerLookup | undefined;
let lookup: MaxIdTunnelPrincipalLookup | undefined;
let prepareLookup: (() => Promise<void>) | undefined;
let recordActivity: ((peerKey: string) => void) | undefined;
let memberAccountLookup: ((accountId: string) => boolean) | undefined;

export function setMaxIdMemberAccountLookup(
  next: ((accountId: string) => boolean) | undefined,
): void {
  memberAccountLookup = next;
}

export function isMaxIdProfileMember(accountIds: readonly string[] | undefined): boolean {
  return accountIds?.some((accountId) => memberAccountLookup?.(accountId) === true) ?? false;
}
const changes = new Set<() => void>();

export function notifyMaxIdTunnelPrincipalsChanged(): void {
  notifyListeners(changes, undefined);
}

export function onMaxIdTunnelPrincipalsChanged(listener: () => void): () => void {
  return registerListener(changes, listener);
}

export function setMaxIdTunnelPrincipalResolver(
  next: MaxIdTunnelPrincipalResolver | undefined,
): void {
  resolver = next;
}

export function isMaxIdTunnelPrincipalAdmitted(
  principal: MaxIdTunnelPrincipal | undefined,
): principal is MaxIdTunnelPrincipal {
  return principal !== undefined;
}

export async function resolveMaxIdTunnelPrincipal(
  peerKey: string,
): Promise<MaxIdTunnelPrincipal | undefined | null> {
  if (!resolver) {
    return null;
  }
  const principal = await resolver(peerKey);
  return isMaxIdTunnelPrincipalAdmitted(principal) ? principal : undefined;
}

export function setMaxIdTunnelPrincipalLookup(
  next: MaxIdTunnelPrincipalLookup | undefined,
  prepare?: () => Promise<void>,
  currentScheduledOwner?: ScheduledOwnerLookup,
): void {
  scheduledOwner = currentScheduledOwner;
  lookup = next;
  prepareLookup = prepare;
  notifyMaxIdTunnelPrincipalsChanged();
}

export async function prepareMaxIdTunnelPrincipalLookup(): Promise<MaxIdTunnelPrincipalLookup> {
  await prepareLookup?.();
  return (peerKey) => {
    const principal = lookup?.(peerKey);
    return isMaxIdTunnelPrincipalAdmitted(principal) ? principal : undefined;
  };
}

export function readMaxIdTunnelPrincipal(
  peerKey: string,
): MaxIdTunnelPrincipal | undefined | null {
  return lookup ? lookup(peerKey) : null;
}

const channelGuards = new WeakMap<MaxIdTunnelPrincipal, () => boolean>();

export function guardBrowserChannel(principal: MaxIdTunnelPrincipal, current: () => boolean) {
  channelGuards.set(principal, current);
}

export function browserChannelGuard(principal: MaxIdTunnelPrincipal) {
  return channelGuards.get(principal);
}

export function snapshotTunnelPrincipal(principal: MaxIdTunnelPrincipal) {
  return browserChannelGuard(principal)
    ? principal
    : freezeJsonSnapshot(structuredClone(principal));
}

export function isMaxIdTunnelPrincipalCurrent(principal: MaxIdTunnelPrincipal): boolean {
  if (!isMaxIdTunnelPrincipalAdmitted(principal)) {
    return false;
  }
  const channel = browserChannelGuard(principal);
  if (channel) {
    return channel();
  }
  const current = lookup?.(principal.peerKey);
  if (!current || current.kind !== principal.kind) {
    return false;
  }
  const original = principal.authority;
  const live = current.authority;
  if (live && "v" in live && (!original || current.peerKey !== principal.peerKey)) {
    return false;
  }
  if (original && (!live || !sameAuthority(original, live))) {
    return false;
  }
  return (
    current.kind === "owner" ||
    current.kind === "node" ||
    (principal.kind === "member" && current.accountId === principal.accountId)
  );
}

export function isMaxIdScheduledPrincipalCurrent(
  principal: MaxIdTunnelPrincipal,
): boolean | null {
  if (
    scheduledOwner &&
    principal.kind !== "node" &&
    principal.authority &&
    "v" in principal.authority &&
    !browserChannelGuard(principal)
  ) {
    const current = scheduledOwner(principal.peerKey, principal);
    return current === null
      ? null
      : current !== undefined && sameAuthority(principal.authority, current);
  }
  return isMaxIdTunnelPrincipalCurrent(principal);
}

export function isSameMaxIdTunnelPrincipal(
  left: MaxIdTunnelPrincipal | undefined,
  right: MaxIdTunnelPrincipal | undefined,
): boolean {
  if (!left || !right) {
    return left === right;
  }
  const a = left.authority;
  const b = right.authority;
  if (!a || !b || left.peerKey !== right.peerKey || left.kind !== right.kind) {
    return false;
  }
  if (!sameAuthority(a, b)) {
    return false;
  }
  if (left.kind === "member" && right.kind === "member") {
    return left.accountId === right.accountId;
  }
  return true;
}

export function maxIdTunnelUser(principal: MaxIdTunnelPrincipal): string | undefined {
  return principal.kind === "member" ? `max-id:${principal.accountId}` : undefined;
}

export function maxIdTunnelRolePolicy(
  principal: MaxIdTunnelPrincipal | Pick<MaxIdTunnelPrincipal, "kind"> | undefined,
): GatewayOperatorRoleDefinition | undefined {
  return principal?.kind === "node"
    ? { scopes: [], agents: [], sessions: { others: "none" } }
    : undefined;
}

export function maxIdSubjectRolePolicy(
  principal: MaxIdTunnelPrincipal | Pick<MaxIdTunnelPrincipal, "kind"> | undefined,
  resolveProfileRole: () => GatewayOperatorRoleDefinition | undefined,
): GatewayOperatorRoleDefinition | undefined {
  if (principal?.kind === "owner") {
    return undefined;
  }
  return (
    maxIdTunnelRolePolicy(principal) ??
    resolveProfileRole() ??
    (principal?.kind === "member"
      ? { scopes: [], agents: [], sessions: { others: "none" } }
      : undefined)
  );
}

export function currentOwnerDevicePrincipal(
  client:
    | {
        connId?: string;
        internal?: {
          maxIdPrincipal?: MaxIdTunnelPrincipal;
          syntheticClient?: boolean;
          remoteIngressPrincipal?: unknown;
        };
      }
    | null
    | undefined,
): MaxIdTunnelPrincipal | undefined {
  const principal = client?.internal?.maxIdPrincipal;
  return principal?.kind === "owner" &&
    client?.connId &&
    !client.internal?.syntheticClient &&
    !client.internal?.remoteIngressPrincipal &&
    isMaxIdTunnelPrincipalCurrent(principal)
    ? principal
    : undefined;
}

export class MaxIdPrincipalChangedError extends OperatorRefusalError {
  constructor() {
    super("sign-in-ended");
  }
}

export async function prepareMaxIdTunnelPrincipal(
  principal: MaxIdTunnelPrincipal,
): Promise<void> {
  if (!browserChannelGuard(principal)) {
    await prepareLookup?.();
  }
  if (!isMaxIdTunnelPrincipalCurrent(principal)) {
    throw new MaxIdPrincipalChangedError();
  }
}

export function recordMaxIdTunnelActivity(principal: MaxIdTunnelPrincipal): void {
  if (isMaxIdTunnelPrincipalCurrent(principal)) {
    recordActivity?.(principal.peerKey);
  }
}

export function setMaxIdTunnelActivityRecorder(next: typeof recordActivity): void {
  recordActivity = next;
}

let nodeDescription: ((peerKey: string) => NodeDescription | undefined) | undefined;

export function setMaxIdNodeDescriptionLookup(next: typeof nodeDescription): void {
  nodeDescription = next;
}

export function openAuroIdNodeDescription(peerKey: string): NodeDescription | undefined {
  return nodeDescription?.(peerKey);
}
