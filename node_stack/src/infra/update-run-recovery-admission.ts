import fs from "node:fs/promises";
import path from "node:path";
import type { MaxStateDatabaseOptions } from "../state/max-state-db-contract.js";
import {
  executeExistingMaxStateRead,
  withArtifactPreservingStateReads,
} from "../state/max-state-db-readonly.js";
import { resolveMaxStateSqlitePath } from "../state/max-state-db.paths.js";
import { pathEntryExists } from "./path-existence.js";
import type { UpdateRecoveryAdmissionOptions } from "./update-run-recovery.js";

export async function assertUpdateRecoveryAdmission(
  options: UpdateRecoveryAdmissionOptions = {},
): Promise<void> {
  options.pluginCohort?.fence.assertCurrent();
  const databasePath = path.resolve(
    options.path ?? resolveMaxStateSqlitePath(options.env ?? process.env),
  );
  await assertUpdateRecoveryDirectoryAdmission(databasePath);
  options.pluginCohort?.fence.assertCurrent();
}

export async function readUpdateRecoveryAdmissionFactsAsync(options: MaxStateDatabaseOptions) {
  const reply = await withArtifactPreservingStateReads(() =>
    executeExistingMaxStateRead(
      options,
      { type: "updateRuns.recoveryAdmission" },
      { current: true },
    ),
  );
  return reply?.facts;
}

export class InterruptedStateRestoreError extends Error {
  override name = "InterruptedStateRestoreError";
}

export async function assertUpdateRecoveryDirectoryAdmission(
  databasePath: string,
): Promise<boolean> {
  const parent = path.dirname(databasePath);
  if (!(await pathEntryExists(parent))) {
    return false;
  }
  const family = (await fs.readdir(parent)).find((name) => name.startsWith(".max-restore-"));
  if (family) {
    throw new InterruptedStateRestoreError(
      `Interrupted shared-database publication left ${path.join(parent, family)}, which may hold the only copy of the original state database; update commands stay read-only. Keep that directory and see https://docs.max.ai/cli/update/repair-and-recovery#interrupted-state-restore.`,
    );
  }
  return true;
}
