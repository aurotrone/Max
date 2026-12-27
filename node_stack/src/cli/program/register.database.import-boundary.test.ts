import { expect, it } from "vitest";
import { findSourceImportBackedges } from "../../../test/helpers/source-import-closure.js";

it("keeps database registration independent of schema and ownership operation runtimes", () => {
  expect(
    findSourceImportBackedges("src/cli/program/register.database.ts", [
      "src/state/max-agent-schema-inspection.ts",
      "src/state/max-database-preflight.ts",
      "src/state/max-state-db-maintenance.ts",
      "src/state/max-state-ownership-operations.ts",
      "src/state/max-state-ownership.ts",
    ]),
  ).toEqual([]);
});
