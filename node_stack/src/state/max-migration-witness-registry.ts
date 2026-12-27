import type { MaxMigrationWitness } from "./max-migration-witness.schema.js";
import { MAX_AGENT_SCHEMA_VERSION } from "./max-schema-versions.js";

export function assertMigrationWitnessRegistryPreserved(
  original: MaxMigrationWitness,
  current: MaxMigrationWitness,
): void {
  if (!current.registryMigrationBinding) {
    return;
  }
  const originalRows = new Map(
    (original.tables.find((table) => table.name === "agent_databases")?.registryRows ?? []).map(
      (row) => [row.locator, row],
    ),
  );
  const currentRows = current.tables.find(
    (table) => table.name === "agent_databases",
  )?.registryRows;
  if (!currentRows || originalRows.size !== currentRows.length) {
    throw new Error("Missing registry row witnesses");
  }
  for (const row of currentRows) {
    const before = originalRows.get(row.locator);
    if (
      !before ||
      before.store !== row.store ||
      (row.schemaVersion !== MAX_AGENT_SCHEMA_VERSION && row.sha256 !== before.sha256)
    ) {
      throw new Error("Unrefreshed registry alias changed during migration");
    }
  }
}
