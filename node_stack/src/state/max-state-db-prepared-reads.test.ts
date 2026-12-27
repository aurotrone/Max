import { constants } from "node:sqlite";
import { expect, it } from "vitest";
import { requireNativeSqliteDatabase } from "../test-utils/native-sqlite.js";
import { withMaxTestState } from "../test-utils/max-test-state.js";
import { withExistingMaxStateDatabaseReadOnly } from "./max-state-db-readonly.js";
import { openMaxStateDatabase } from "./max-state-db.js";
import { assertMaxStateWriteAllowed } from "./max-state-ownership.js";

it("keeps prepared queries reusable across ordinary reads and ownership checks", async () => {
  await withMaxTestState({ label: "state-prepared-reads" }, async ({ env }) => {
    const { db, path } = openMaxStateDatabase({ env });
    db.exec("CREATE TABLE prepared_read (value INTEGER); INSERT INTO prepared_read VALUES (42)");
    let readPreparations = 0;
    requireNativeSqliteDatabase(db).setAuthorizer((action, table) => {
      if (action === constants.SQLITE_READ && table === "prepared_read") {
        readPreparations++;
      }
      return constants.SQLITE_OK;
    });
    const read = db.prepare("SELECT value FROM prepared_read");
    expect(read.get()).toEqual({ value: 42 });
    expect(readPreparations).toBe(1);

    for (let iteration = 0; iteration < 3; iteration++) {
      expect(withExistingMaxStateDatabaseReadOnly(() => read.get(), { env })).toEqual({
        value: 42,
      });
      assertMaxStateWriteAllowed({ database: db, databasePath: path, env });
      expect(read.get()).toEqual({ value: 42 });
    }

    expect(readPreparations).toBe(1);
  });
});
