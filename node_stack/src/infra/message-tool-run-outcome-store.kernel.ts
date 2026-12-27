import type { Insertable } from "kysely";
import type { DB as MaxAgentKyselyDatabase } from "../state/max-agent-db.generated.js";

export type MessageToolRunOutcomeInsert = Insertable<
  MaxAgentKyselyDatabase["message_tool_run_outcomes"]
>;
