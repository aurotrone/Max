import type { Selectable } from "kysely";
import type { DB as MaxStateKyselyDatabase } from "../../../state/max-state-db.generated.js";

export type SubagentRunSqliteRow = Selectable<MaxStateKyselyDatabase["subagent_runs"]>;
export type SubagentRunSqliteWriteRow = Omit<SubagentRunSqliteRow, "maintenance_protected"> & {
  maintenance_protected?: number | null;
};
