import { getSqliteMemorySearchFtsSchemas } from "../infra/database-engine/sqlite-memory-search-fragments.js";
import { MAX_AGENT_SCHEMA_SQL } from "./max-agent-schema.js";

export const AGENT_FTS_SCHEMAS = [MAX_AGENT_SCHEMA_SQL, ...getSqliteMemorySearchFtsSchemas()];
