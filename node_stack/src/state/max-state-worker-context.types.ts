import type { SqliteWorkerStateContext } from "../infra/sqlite-worker-state-context.js";
import type {
  MaxDatabaseMaintenanceScope,
  MaxStateDatabaseReadAdmission,
} from "./max-state-db-async-lifecycle.js";

export type MaxStateWorkerContext = Omit<SqliteWorkerStateContext, "environment"> & {
  environment: {
    MAX_STATE_DIR: string;
    MAX_SUPERVISOR_MODE?: "external";
  };
  admission: MaxStateDatabaseReadAdmission;
  assertPublicationCurrent?: () => void;
  runInCapturedSchemaScope?: <T>(operation: () => T) => T;
  maintenanceScope?: MaxDatabaseMaintenanceScope;
};
