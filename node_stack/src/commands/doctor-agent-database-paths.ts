import { existsSync } from "node:fs";
import { note } from "../../packages/terminal-core/src/note.js";
import { executeSqliteQuerySync, getNodeSqliteKysely } from "../infra/kysely-sync.js";
import { readOnlyOpenWouldCreateSqliteSidecars } from "../infra/sqlite-files.js";
import {
  planMaxAgentDatabasePathRepairs,
  repairMaxAgentDatabasePaths,
} from "../state/max-agent-db-path-repair.js";
import { invalidateRegisteredAgentDatabasesMemo } from "../state/max-agent-db-registry-listing.js";
import { withExistingMaxStateDatabaseCurrentReadOnly } from "../state/max-state-db-readonly.js";
import type { DB } from "../state/max-state-db.generated.js";
import { runMaxStateWriteTransaction } from "../state/max-state-db.js";
import { resolveMaxStateSqlitePath } from "../state/max-state-db.paths.js";
import { isUpdateDoctorLintPass } from "./doctor/shared/update-phase.js";

export function noteDoctorAgentDatabasePathHealth(params: {
  env: NodeJS.ProcessEnv;
  shouldRepair: boolean;
}): string[] {
  if (!params.shouldRepair || !agentDatabasePathRepairsMayExist(params.env)) {
    return [];
  }
  const report = runMaxStateWriteTransaction(
    (database) => repairMaxAgentDatabasePaths(database, isUpdateDoctorLintPass(params.env)),
    { env: params.env },
    { operationLabel: "doctor.agent-database-paths" },
  );
  if (report.repaired > 0) {
    invalidateRegisteredAgentDatabasesMemo({ env: params.env });
    note(`Repaired ${report.repaired} agent database path registration(s).`, "Doctor changes");
  }
  if (report.warnings.length > 0) {
    note(report.warnings.join("\n"), "Doctor warnings");
  }
  return report.warnings;
}

function countMaxAgentDatabasePathRepairs(env: NodeJS.ProcessEnv): number {
  return (
    withExistingMaxStateDatabaseCurrentReadOnly(
      ({ db, path }) =>
        planMaxAgentDatabasePathRepairs(
          path,
          executeSqliteQuerySync(
            db,
            getNodeSqliteKysely<Pick<DB, "agent_databases">>(db)
              .selectFrom("agent_databases")
              .selectAll()
              .orderBy("last_seen_at", "desc")
              .orderBy("path"),
          ).rows,
        ).pending,
      { env, allowNativeRead: true },
    ) ?? 0
  );
}

function agentDatabasePathRepairsMayExist(env: NodeJS.ProcessEnv): boolean {
  const statePath = resolveMaxStateSqlitePath(env);
  try {
    return (
      (existsSync(statePath) && readOnlyOpenWouldCreateSqliteSidecars(statePath)) ||
      countMaxAgentDatabasePathRepairs(env) > 0
    );
  } catch {
    return true;
  }
}
