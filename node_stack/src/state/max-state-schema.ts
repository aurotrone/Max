import { fileURLToPath } from "node:url";

export const MAX_STATE_SCHEMA_SQL = process
  .getBuiltinModule("node:fs")
  .readFileSync(fileURLToPath(new URL("./max-state-schema.sql", import.meta.url)), "utf8");
