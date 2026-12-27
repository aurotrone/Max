import { resolveMaxStateSqlitePath } from "../state/max-state-db.paths.js";
import * as workerStore from "../state/max-state-worker-store.js";
import { sqliteWorkerOwnerProbe as probe } from "./sqlite-worker-owner-probe.test-support.js";

export function blockTelemetryPersistence(): () => void {
  const databasePath = resolveMaxStateSqlitePath();
  let blocked = true;
  probe.command(workerStore, (command, executeOptions, scope, context) =>
    blocked &&
    context.admission.databasePath === databasePath &&
    command.type === "telemetry.persistSuccess"
      ? Promise.reject(new Error("Telemetry persistence unavailable"))
      : scope.execute(command, executeOptions),
  );
  return () => {
    blocked = false;
  };
}
