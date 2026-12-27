import { fileURLToPath } from "node:url";

export const MAX_AGENT_SCHEMA_SQL = process
  .getBuiltinModule("node:fs")
  .readFileSync(fileURLToPath(new URL("./max-agent-schema.sql", import.meta.url)), "utf8");
