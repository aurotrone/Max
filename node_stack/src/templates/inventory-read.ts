import { executeExistingMaxStateRead } from "../state/max-state-db-readonly.js";
import type { MaxStateDatabaseOptions } from "../state/max-state-db.js";
import type { MaxStateReadOptions } from "../state/max-state-read.types.js";
import type { TemplateInventory } from "./inventory-read.kernel.js";

export async function readTemplateInventory(
  options: MaxStateDatabaseOptions = {},
  readOptions?: MaxStateReadOptions,
): Promise<TemplateInventory> {
  const reply = await executeExistingMaxStateRead(
    options,
    { type: "templates.inventory" },
    readOptions,
  );
  if (!reply) {
    return { installs: [], packages: [], workspaceFiles: [], mcpServers: [], cronJobs: [] };
  }
  return reply.inventory;
}
