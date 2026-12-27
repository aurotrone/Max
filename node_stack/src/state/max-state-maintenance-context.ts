import { AsyncLocalStorage } from "node:async_hooks";
import fs, { type BigIntStats } from "node:fs";
import { resolveIdentityPathViaExistingAncestorSync } from "../infra/path-existence.js";
import { resolveGlobalSingleton } from "../shared/global-singleton.js";

export type MaintenanceResource = {
  phase:
    | "agent-resources"
    | "agent-handles"
    | "shared-leases"
    | "shared-resources"
    | "shared-references"
    | "shared-handles";
  close: () => void | Promise<void>;
};

export type AgentSchemaMigration = {
  agentId: string;
  path: string;
  foundVersion: number;
  supportedVersion: number;
};

export type MaxDatabaseMaintenanceScope = {
  readonly ownsSchemaMaintenance: boolean;
  readonly sqliteIntegrityCheck?: "quick" | "full";
  assertOwnerCurrent(this: void, access?: "read"): void;
  assertDatabaseAccess(this: void, databasePath: string): void;
  assertCleanupDatabaseAccess(this: void, databasePath: string): void;
  assertAdmissionLifecycle(this: void): void;
  assertAdmission(this: void): void;
  assertReadAdmission(this: void): void;
  addAgentSchemaMigrationCheck(check: (migration: AgentSchemaMigration) => void): void;
  assertAgentSchemaMigration(migration: AgentSchemaMigration): void;
  run<T>(operation: () => T): T;
  track<T>(operation: Promise<T>): Promise<T>;
  own(
    resource: object,
    phase: MaintenanceResource["phase"],
    close: MaintenanceResource["close"],
  ): void;
  close(beforeResources?: () => void | Promise<void>): Promise<void>;
};

const liveAuthorityReads = resolveGlobalSingleton(
  Symbol.for("max.maintenanceLiveAuthorityReads"),
  () => new WeakMap<MaxDatabaseMaintenanceScope, Set<string>>(),
);

export function allowsMaintenanceLiveAuthorityReads(
  scope: MaxDatabaseMaintenanceScope,
  pathname: string,
): boolean {
  const canonicalPath = resolveIdentityPathViaExistingAncestorSync(pathname);
  return hasAdmittedMaintenanceLiveAuthorityReads(scope, canonicalPath);
}

export function hasAdmittedMaintenanceLiveAuthorityReads(
  scope: MaxDatabaseMaintenanceScope,
  pathname: string,
): boolean {
  for (
    let current: MaxDatabaseMaintenanceScope | undefined = scope;
    current;
    current = maintenanceResources.parents.get(current)
  ) {
    if (liveAuthorityReads.get(current)?.has(pathname)) {
      return true;
    }
  }
  return false;
}

export function maintenanceOwnerHasSourceCustody(
  scope: MaxDatabaseMaintenanceScope | undefined,
  pathname: string,
): boolean {
  if (!scope?.ownsSchemaMaintenance) {
    return false;
  }
  scope.assertReadAdmission();
  return !allowsMaintenanceLiveAuthorityReads(scope, pathname);
}

export function readCustodiedDrainedSqliteSource(pathname: string): BigIntStats | undefined {
  if (!maintenanceOwnerHasSourceCustody(getMaxDatabaseMaintenanceScope(), pathname)) {
    return undefined;
  }
  const canonicalPath = resolveIdentityPathViaExistingAncestorSync(pathname);
  if (
    fs.existsSync(`${canonicalPath}-journal`) ||
    (fs.statSync(`${canonicalPath}-wal`, { throwIfNoEntry: false })?.size ?? 0) > 0
  ) {
    return undefined;
  }
  return fs.statSync(canonicalPath, { bigint: true });
}

const MAINTENANCE_IN_PROCESS_COPY_MAX_BYTES = 64 * 1024 * 1024;

export function maintenanceOwnerMayCopySourcesInProcess(
  scope: MaxDatabaseMaintenanceScope | undefined,
  pathname: string,
): boolean {
  if (!maintenanceOwnerHasSourceCustody(scope, pathname)) {
    return false;
  }
  let bytes = 0;
  for (const suffix of ["", "-wal", "-shm", "-journal"]) {
    bytes += fs.statSync(`${pathname}${suffix}`, { throwIfNoEntry: false })?.size ?? 0;
    if (bytes > MAINTENANCE_IN_PROCESS_COPY_MAX_BYTES) {
      return false;
    }
  }
  return true;
}

export const maintenanceResources = resolveGlobalSingleton(
  Symbol.for("max.databaseMaintenanceResources"),
  () => ({
    current: new AsyncLocalStorage<{
      scope: MaxDatabaseMaintenanceScope;
      active: boolean;
      workerAccess?: boolean;
    }>(),
    claims: new WeakMap<
      object,
      MaintenanceResource & { scope: MaxDatabaseMaintenanceScope; release: () => void }
    >(),
    parents: new WeakMap<MaxDatabaseMaintenanceScope, MaxDatabaseMaintenanceScope>(),
  }),
);

export function getMaxDatabaseMaintenanceScope():
  | MaxDatabaseMaintenanceScope
  | undefined {
  return maintenanceResources.current.getStore()?.scope;
}

export function isMaxDatabaseMaintenanceWorkerAccess(): boolean {
  return maintenanceResources.current.getStore()?.workerAccess === true;
}

export function admitMaxMaintenanceLiveAuthorityReads(pathname: string): void {
  const scope = getMaxDatabaseMaintenanceScope();
  if (!scope?.ownsSchemaMaintenance) {
    throw new Error("Live authority reads require database maintenance ownership");
  }
  scope.assertDatabaseAccess(pathname);
  let admitted = liveAuthorityReads.get(scope);
  if (!admitted) {
    admitted = new Set();
    liveAuthorityReads.set(scope, admitted);
  }
  admitted.add(resolveIdentityPathViaExistingAncestorSync(pathname));
  admitted.add(pathname);
}

export function runOutsideMaxDatabaseMaintenanceScope<T>(operation: () => T): T {
  return maintenanceResources.current.exit(operation);
}

export function isMaxDatabaseMaintenanceResourceOwned(
  resource: object,
  scope: MaxDatabaseMaintenanceScope,
): boolean {
  return maintenanceResources.claims.get(resource)?.scope === scope;
}

export function getMaxDatabaseMaintenanceResourceScope(
  resource: object,
): MaxDatabaseMaintenanceScope | undefined {
  return maintenanceResources.claims.get(resource)?.scope;
}

export function runMaintenance<T>(
  scope: MaxDatabaseMaintenanceScope,
  operation: () => T,
  workerAccess = isMaxDatabaseMaintenanceWorkerAccess(),
): T {
  const accepted = { scope, active: true, workerAccess };
  try {
    const result = maintenanceResources.current.run(accepted, operation);
    if (result instanceof Promise) {
      const settled = () => {
        accepted.active = false;
      };
      void result.then(settled, settled);
      void scope.track(result);
    } else {
      accepted.active = false;
    }
    return result;
  } catch (error) {
    accepted.active = false;
    throw error;
  }
}

export function captureMaxDatabaseMaintenanceResource(
  resource: object,
  expectedScope: MaxDatabaseMaintenanceScope,
) {
  const claim = maintenanceResources.claims.get(resource);
  const assertCurrent = () => {
    expectedScope.assertOwnerCurrent();
    if (claim?.scope !== expectedScope || maintenanceResources.claims.get(resource) !== claim) {
      throw new Error("Database maintenance resource owner changed");
    }
  };
  assertCurrent();
  return {
    assertCurrent,
    async run<T>(operation: () => Promise<T>): Promise<T> {
      assertCurrent();
      return runMaintenance(expectedScope, operation);
    },
    async runWorker<T>(operation: () => Promise<T>): Promise<T> {
      assertCurrent();
      return runMaintenance(expectedScope, operation, true);
    },
  };
}

export function observeMaxDatabaseMaintenanceResource(resource: object | undefined): void {
  if (!resource) {
    return;
  }
  const claim = maintenanceResources.claims.get(resource);
  const current = getMaxDatabaseMaintenanceScope();
  if (!claim) {
    return;
  }
  const owner = commonMaintenanceAncestor(claim.scope, current);
  if (owner === claim.scope) {
    return;
  }
  claim.scope.assertAdmission();
  claim.release();
  maintenanceResources.claims.delete(resource);
  if (owner) {
    owner.own(resource, claim.phase, claim.close);
  }
}

function commonMaintenanceAncestor(
  owner: MaxDatabaseMaintenanceScope,
  scope: MaxDatabaseMaintenanceScope | undefined,
): MaxDatabaseMaintenanceScope | undefined {
  const ancestors = new Set<MaxDatabaseMaintenanceScope>();
  for (
    let current: MaxDatabaseMaintenanceScope | undefined = owner;
    current;
    current = maintenanceResources.parents.get(current)
  ) {
    ancestors.add(current);
  }
  for (let current = scope; current; current = maintenanceResources.parents.get(current)) {
    if (ancestors.has(current)) {
      return current;
    }
  }
  return undefined;
}
