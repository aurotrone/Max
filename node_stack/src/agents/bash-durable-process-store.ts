import { executeSqliteQuerySync, getNodeSqliteKysely } from "../infra/kysely-sync.js";
import type { EngineConnection } from "../infra/sql-connection.js";
import { retryBusyWorkerBegin } from "../infra/sqlite-worker-admission-retry.js";
import { createSqliteWorkerWriteAdmission } from "../infra/sqlite-worker-store.js";
import type { RunExit } from "../process/supervisor/types.js";
import { executeExistingMaxStateRead } from "../state/max-state-db-readonly.js";
import { tableExists } from "../state/max-state-db-schema-helpers.js";
import type { DB } from "../state/max-state-db.generated.js";
import { createMaxStateSchemaEnsurer } from "../state/max-state-feature-schema-ensure.js";
import { captureMaxStateWorkerContext } from "../state/max-state-worker-context.js";
import type { WorkerWriteOperationContext } from "../state/worker-operation-registry.js";
import type { ProcessSession } from "./bash-process-registry.js";

export type DurableProcessRecord = Pick<
  ProcessSession,
  | "id"
  | "title"
  | "scopeKey"
  | "cwd"
  | "startedAt"
  | "startedByRunId"
  | "startedByTaskRunId"
  | "cleanupMs"
  | "maxOutputChars"
  | "notifyOnExit"
  | "notifyOnExitEmptySuccess"
  | "cancellationRequested"
  | "operatorSource"
> & {
  kind?: "ordinary";
  sandboxed?: true;
  agentId: string;
  sessionKey: string;
  unitName: string;
  command: string;
  logPath: string;
  result?: Pick<RunExit, "reason" | "exitCode" | "exitSignal" | "durationMs">;
  endedAt?: number;
  notificationSettled?: boolean;
};
type Mutation = { id: string; recordJson?: string };
const ensureSchema = createMaxStateSchemaEnsurer({
  table: "durable_background_processes",
  operationLabel: "durable-process.schema.ensure",
});

export const durableProcessOperations = {
  "durableProcess.write": function writeDurableProcess(
    input: Mutation,
    context: WorkerWriteOperationContext,
  ): void {
    const database = context.open();
    ensureSchema({ ...context.stateOptions(), database });
    retryBusyWorkerBegin(
      database,
      ({ db }) => {
        const k = getNodeSqliteKysely<Pick<DB, "durable_background_processes">>(db);
        const row = { id: input.id, record_json: input.recordJson ?? "" };
        executeSqliteQuerySync(
          db,
          input.recordJson
            ? k
                .insertInto("durable_background_processes")
                .values(row)
                .onConflict((conflict) => conflict.column("id").doUpdateSet(row))
            : k.deleteFrom("durable_background_processes").where("id", "=", input.id),
        );
      },
      (operation, busyTimeoutMs) =>
        context.writeAdmitted(operation, {
          operationLabel: "durable-process.write",
          busyTimeoutMs,
        }),
    );
  },
};
export const durableProcessReadOperations = {
  "durableProcess.list": function listDurableProcesses(_input: undefined, db: EngineConnection) {
    return {
      type: "durableProcess.list" as const,
      records: !tableExists(db, "durable_background_processes")
        ? []
        : executeSqliteQuerySync(
            db,
            getNodeSqliteKysely<Pick<DB, "durable_background_processes">>(db)
              .selectFrom("durable_background_processes")
              .select("record_json")
              .orderBy("id"),
            // SAFETY: The registry is the sole writer of this private, typed JSON record.
          ).rows.map((row) => JSON.parse(row.record_json) as DurableProcessRecord),
    };
  },
};

export function createDurableProcessStore(
  options: { env?: NodeJS.ProcessEnv; assertCurrent?: () => void } = {},
) {
  const context = captureMaxStateWorkerContext({ env: options.env });
  const assertOwned = () => {
    context.admission.assertCurrent();
    context.maintenanceScope?.assertAdmission();
    options.assertCurrent?.();
  };
  const write = async (input: Mutation, assertCurrent?: () => void) => {
    const guard = () => {
      assertOwned();
      assertCurrent?.();
    };
    guard();
    const { runMaxStateWorkerOperation } =
      await import("../state/max-state-worker-store.js");
    await runMaxStateWorkerOperation(
      context,
      (scope) => scope.execute({ type: "durableProcess.write", input }),
      {
        assertCurrent: guard,
        createAdmission: createSqliteWorkerWriteAdmission(guard, [context.admission.databasePath]),
      },
    );
  };
  return {
    assertCurrent: assertOwned,
    async list(): Promise<DurableProcessRecord[]> {
      assertOwned();
      const reply = await executeExistingMaxStateRead(
        { path: context.admission.databasePath, env: context.environment },
        { type: "durableProcess.list", input: undefined },
        { context, current: true },
      );
      assertOwned();
      return reply?.type === "durableProcess.list" ? reply.records : [];
    },
    upsert: (record: DurableProcessRecord, guard?: () => void) =>
      write({ id: record.id, recordJson: JSON.stringify(record) }, guard),
    remove: (id: string) => write({ id }),
  };
}
