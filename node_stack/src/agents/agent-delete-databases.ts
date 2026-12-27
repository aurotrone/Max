import path from "node:path";
import { memorySessionActorOwners } from "../config/sessions/session-actor-memory-owner.js";
import type { MaxConfig } from "../config/types.max.js";
import { isPathInside } from "../infra/path-guards.js";
import { resolveSqliteDatabaseFilePaths } from "../infra/sqlite-files.js";
import {
  runSqliteReadOnlyOperation,
  withSqliteReadOnlyWorkerScope,
} from "../infra/sqlite-readonly-worker.js";
import { normalizeAgentId } from "../routing/session-key.js";
import { assertNoAgentDatabaseLeasesAsync } from "../state/agent-deletion-journal.js";
import type { MaxRegisteredAgentDatabase } from "../state/max-agent-db-contract.js";
import { prepareMaxAgentDatabaseRegistrySnapshotRead } from "../state/max-agent-db-registry-listing.js";
import {
  closeMaxAgentDatabaseByPathAsync,
  resolveIncognitoMaxAgentSqlitePath,
  resolveMaxAgentSqlitePath,
} from "../state/max-agent-db.js";
import type { MaxStateDatabaseOptions } from "../state/max-state-db-contract.js";
import { executeExistingMaxStateRead } from "../state/max-state-db-readonly.js";
import { captureMaxStateReadWorkerContext } from "../state/max-state-worker-context.js";
import { trajectoryFilesForDeletion } from "../trajectory/runtime-log.js";
import { findOverlappingWorkspaceAgentIds } from "./agent-delete-safety.js";
import { assertAgentSessionStoreDeletionBlocker } from "./agent-delete-session-store-safety.js";
import {
  assertAgentSessionStoreDeletionTargetsCurrent,
  prepareAgentSessionStoreDeletionSafety,
} from "./agent-delete-session-store-safety.targets.js";
import {
  isPathOwnedByAnotherRegisteredAgent,
  normalizeAgentDirRegistryPath,
  registerResolvedAgentDir,
  resolveRegisteredAgentIdForDir,
  unregisterResolvedAgentDir,
} from "./agent-dir-registry.js";
import type { AgentDeletionOperation } from "./agent-lifecycle-registry.js";
import { listAgentIds, resolveAgentDir } from "./agent-scope.js";
import { closeAuthProfileReadPool } from "./auth-profiles/sqlite-read-pool.js";

export { AgentSharedStoreOwnerError } from "./agent-delete-session-store-safety.js";

function resolveAgentDeleteRuntimeDirs(
  agentId: string,
  agentDir: string,
  registeredDatabases: readonly MaxRegisteredAgentDatabase[],
): string[] {
  const normalizedId = normalizeAgentId(agentId);
  return [
    agentDir,
    ...registeredDatabases
      .filter((entry) => normalizeAgentId(entry.agentId) === normalizedId)
      .map((entry) => path.dirname(entry.path)),
  ];
}

function resolveAgentDeleteDatabasePaths(
  agentId: string,
  agentDir: string,
  registeredPaths: readonly string[],
  env?: NodeJS.ProcessEnv,
): Set<string> {
  return new Set([
    resolveMaxAgentSqlitePath({ agentId, env }),
    resolveMaxAgentSqlitePath({
      agentId,
      env,
      path: path.join(agentDir, "max-agent.sqlite"),
    }),
    ...registeredPaths,
  ]);
}

export async function drainAgentDeleteDatabaseWork(
  deletion: AgentDeletionOperation,
  options: MaxStateDatabaseOptions = {},
): Promise<void> {
  const { retireSessionHistoryWorkerDatabases } =
    await import("../config/sessions/session-transcript-worker-resources.js");
  const { agentId, agentDir, databasePaths } = deletion.entry;
  await deletion.assertCurrentAsync();
  await retireSessionHistoryWorkerDatabases({
    agentId,
    paths: [
      ...resolveAgentDeleteDatabasePaths(agentId, agentDir, databasePaths, options.env),
      resolveIncognitoMaxAgentSqlitePath({ agentId, env: options.env }),
    ],
  });
  await deletion.assertCurrentAsync();
}

export async function retireAgentDeleteRuntime(
  deletion: Pick<AgentDeletionOperation, "entry" | "assertCurrentAsync">,
  agentDirs: readonly string[],
): Promise<void> {
  const agentId = deletion.entry.agentId;
  const { retirePreparedModelRuntimeAgent } = await import("./prepared-model-runtime.js");
  await deletion.assertCurrentAsync();
  await retirePreparedModelRuntimeAgent({ agentId, agentDirs });
  await deletion.assertCurrentAsync();
}

export async function finishAgentDeleteDatabases(params: {
  deletion: AgentDeletionOperation;
  agentDir: string;
  deleteFiles: boolean;
  complete: boolean;
}): Promise<void> {
  const { deletion, agentDir, deleteFiles, complete } = params;
  await deletion.assertCurrentAsync();
  if (!complete) {
    return;
  }
  const agentId = deletion.entry.agentId;
  unregisterResolvedAgentDir({ agentId, agentDir });
  await deletion.finish({ unregisterDatabases: deleteFiles });
}

export async function readAgentDeleteDatabaseRegistry(options: MaxStateDatabaseOptions = {}) {
  const read = await prepareMaxAgentDatabaseRegistrySnapshotRead({
    ...options,
    includeIncompatibleSchemaVersions: true,
    fresh: true,
  }).read();
  read.assertCurrent();
  if (read.result.status !== "available") {
    throw new Error("Max agent database registry is unavailable during deletion.");
  }
  return read.result.entries;
}

export async function readRegisteredAgentDatabasePaths(agentId: string): Promise<string[]> {
  return (await readAgentDeleteDatabaseRegistry())
    .filter((entry) => normalizeAgentId(entry.agentId) === agentId)
    .map((entry) => entry.path);
}

export function prepareJournaledAgentDirOwnership(
  cfg: MaxConfig,
  agentId: string,
  agentDir: string,
): void {
  for (const configuredAgentId of listAgentIds(cfg)) {
    resolveAgentDir(cfg, configuredAgentId);
  }
  const registeredOwner = resolveRegisteredAgentIdForDir(agentDir);
  if (registeredOwner !== undefined) {
    return;
  }
  registerResolvedAgentDir({ agentId, agentDir });
}

export async function assertAgentSessionStoreDeletionSafe(
  cfg: MaxConfig,
  agentId: string,
  options: MaxStateDatabaseOptions = {},
): Promise<void> {
  if (!cfg.session?.store?.trim()) {
    return;
  }
  const input = prepareAgentSessionStoreDeletionSafety(cfg, agentId, options.env ?? process.env);
  const context = captureMaxStateReadWorkerContext({
    path: options.database?.path ?? options.path,
    env: input.env,
  });
  const reply = await executeExistingMaxStateRead(
    { path: context.admission.databasePath, env: context.environment },
    {
      type: "agentDeletion.sessionStoreBlocker",
      input: {
        ...input,
        databasePath: context.admission.databasePath,
        env: context.environment,
      },
    },
    { context, current: true },
  );
  context.admission.assertCurrent();
  assertAgentSessionStoreDeletionTargetsCurrent(input.targets);
  let blocker = reply?.blocker;
  if (!reply) {
    const anchor = input.targets.candidates.find(({ identity }) =>
      identity.key.startsWith("file:"),
    );
    if (anchor) {
      const result = await withSqliteReadOnlyWorkerScope(() =>
        runSqliteReadOnlyOperation(
          anchor.identity.canonicalPath,
          { type: "agentRetirement.sessionStoreBlocker", input },
          { source: "canonical", expectedIdentity: anchor.identity.key, env: input.env },
        ),
      );
      context.admission.assertCurrent();
      assertAgentSessionStoreDeletionTargetsCurrent(input.targets);
      blocker = result.blocker;
    }
  }
  assertAgentSessionStoreDeletionBlocker(input.agentId, blocker);
}

export function resolveSurvivingDatabaseFilePaths(
  registeredDatabases: readonly MaxRegisteredAgentDatabase[],
  agentId: string,
  env?: NodeJS.ProcessEnv,
): string[] {
  return [
    ...new Set(
      registeredDatabases
        .filter((entry) => normalizeAgentId(entry.agentId) !== agentId)
        .flatMap((entry) => resolveSqliteDatabaseFilePaths(entry.path))
        .map((pathname) => normalizeAgentDirRegistryPath(pathname, env)),
    ),
  ];
}

export function isPathOwnedBySurvivingAgent(
  cfg: MaxConfig,
  agentId: string,
  pathname: string,
  survivingDatabaseFilePaths: readonly string[] = [],
  env?: NodeJS.ProcessEnv,
): boolean {
  const canonicalPath = normalizeAgentDirRegistryPath(pathname, env);
  return (
    isPathOwnedByAnotherRegisteredAgent({ agentId, pathname, env }) ||
    findOverlappingWorkspaceAgentIds(cfg, agentId, pathname, env).length > 0 ||
    survivingDatabaseFilePaths.some(
      (databasePath) =>
        databasePath === canonicalPath ||
        isPathInside(databasePath, canonicalPath) ||
        isPathInside(canonicalPath, databasePath),
    )
  );
}

export async function prepareAgentDeleteDatabases(
  cfg: MaxConfig,
  agentId: string,
  agentDir: string,
  options: MaxStateDatabaseOptions = {},
  deletion?: AgentDeletionOperation,
) {
  const registeredDatabases = await readAgentDeleteDatabaseRegistry(options);
  const survivingDatabaseFilePaths = resolveSurvivingDatabaseFilePaths(
    registeredDatabases,
    agentId,
    options.env,
  );
  const registeredDatabasePaths = resolveAgentDeleteDatabasePaths(
    agentId,
    agentDir,
    registeredDatabases
      .filter((entry) => normalizeAgentId(entry.agentId) === agentId)
      .map((entry) => entry.path),
    options.env,
  );
  for (const databasePath of registeredDatabasePaths) {
    if (deletion) {
      await deletion.assertCurrentAsync();
    }
    await closeMaxAgentDatabaseByPathAsync(databasePath, agentId);
  }
  if (deletion) {
    await deletion.assertCurrentAsync();
  }
  memorySessionActorOwners.closeDatabase({
    agentId,
    path: resolveIncognitoMaxAgentSqlitePath({ agentId, env: options.env }),
  });
  const databasePaths = [...registeredDatabasePaths].filter((pathname) =>
    resolveSqliteDatabaseFilePaths(pathname).every(
      (filePath) =>
        !isPathOwnedBySurvivingAgent(
          cfg,
          agentId,
          filePath,
          survivingDatabaseFilePaths,
          options.env,
        ),
    ),
  );
  if (deletion) {
    await deletion.assertCurrentAsync();
  }
  for (const databasePath of databasePaths) {
    closeAuthProfileReadPool({ kind: "database", databasePath });
  }
  if (deletion) {
    await deletion.runWithWorker((scope, guard) =>
      scope.execute({ type: "agentDeletion.assertNoDatabaseLeases", input: { guard } }),
    );
  } else {
    await assertNoAgentDatabaseLeasesAsync(agentId, options);
  }
  const fileGroups = databasePaths.map(resolveSqliteDatabaseFilePaths);
  const relocatedFileGroups = fileGroups.filter((fileGroup) => {
    const relative = path.relative(agentDir, fileGroup[0] ?? agentDir);
    return relative.startsWith("..") || path.isAbsolute(relative);
  });
  if (deletion?.entry.deleteFiles && relocatedFileGroups.length) {
    const logs: string[] = [];
    for (const [databasePath] of relocatedFileGroups) {
      if (databasePath) {
        for (const file of await trajectoryFilesForDeletion(databasePath)) {
          logs.push(file);
        }
      }
    }
    if (logs.length) {
      await deletion.fenceDatabasePaths([...deletion.entry.databasePaths, ...logs]);
    }
  }
  return {
    agentDirs: resolveAgentDeleteRuntimeDirs(agentId, agentDir, registeredDatabases),
    registrationPaths: [...registeredDatabasePaths],
    readerPaths: databasePaths,
    fileGroups,
    relocatedFileGroups,
  };
}
