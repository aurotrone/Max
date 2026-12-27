import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { isPostgresSqlConnection } from "../infra/sql-connection.js";
import { withMaxTestState } from "../test-utils/max-test-state.js";
import type {
  MaxAgentDatabase,
  MaxAgentDatabaseOptions,
} from "./max-agent-db-contract.js";
import {
  getMaxAgentDatabaseValidation,
  invalidateMaxAgentDatabaseValidation,
} from "./max-agent-db-validation-cache.js";
import {
  closeMaxAgentDatabaseByPath,
  openMaxAgentDatabase,
} from "./max-agent-db.js";

type NativeAgentDatabase = MaxAgentDatabase & { db: DatabaseSync };

function assertNativeAgentDatabase(
  database: MaxAgentDatabase,
): asserts database is NativeAgentDatabase {
  if (isPostgresSqlConnection(database.db)) {
    throw new Error("Native validation fixture requires SQLite");
  }
}

export async function withReceiptFixture(
  populated: boolean,
  run: (
    database: NativeAgentDatabase,
    options: MaxAgentDatabaseOptions,
  ) => void | Promise<void>,
) {
  await withMaxTestState({ scenario: "minimal" }, async ({ env }) => {
    const options = { agentId: "main", env };
    let database = openMaxAgentDatabase(options);
    assertNativeAgentDatabase(database);
    if (populated) {
      database.db.exec(`INSERT INTO session_nodes
        (session_key, current_session_id, entry_json, updated_at)
        VALUES ('agent:main:existing', 'existing', '{"sessionId":"existing","updatedAt":1}', 1);
        UPDATE session_nodes SET entry_valid = 1;
        DELETE FROM session_canonical_validation_pending;`);
      invalidateMaxAgentDatabaseValidation(database.path, "a maintenance write");
      closeMaxAgentDatabaseByPath(database.path);
      database = openMaxAgentDatabase(options);
      assertNativeAgentDatabase(database);
    }
    await run(database, options);
  });
}

export function independentWorkerReceipt(database: MaxAgentDatabase) {
  const receipt = getMaxAgentDatabaseValidation(database);
  if (!receipt) {
    throw new Error("Expected physical validation receipt");
  }
  return {
    ...receipt,
    receiptId: randomUUID(),
    valid: receipt.valid.slice(0),
    revokedBy: receipt.revokedBy.slice(0),
    canonicalReady: receipt.canonicalReady.slice(0),
  };
}
