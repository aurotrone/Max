import type { DatabaseSync } from "node:sqlite";
import { isPromiseLike } from "@max/normalization-core/promise-like";
import { cloneEnvWithPlatformSemantics } from "../config/config-env-vars.js";
import { resolveStateDir } from "../config/state-dir.js";
import { assertExistingDatabaseIdentity } from "../infra/sqlite-worker-identity.js";
import { waitForAgentDatabaseWriteAdmission } from "./agent-database-preparation-context.js";
import { retainAgentDatabase } from "./max-agent-db-borrower.js";
import type {
  MaxAgentDatabase,
  MaxAgentDatabaseOptions,
} from "./max-agent-db-contract.js";
import { readMaxAgentDatabaseIdentity } from "./max-agent-db-identity.js";
import {
  getMaxAgentDatabaseIfOpen,
  withMaxAgentDatabaseRuntime,
} from "./max-agent-db.js";
import { resolveMaxAgentSqlitePath } from "./max-agent-db.paths.js";
import { runMaxAgentWriteAdmission } from "./max-agent-write-admission.js";

export async function withMaxAgentDatabaseWrite<T>(
  inputOptions: MaxAgentDatabaseOptions,
  operation: (database: MaxAgentDatabase) => T,
  expectedDatabase?: DatabaseSync,
  signal?: AbortSignal,
): Promise<T> {
  const options = {
    ...inputOptions,
    env: cloneEnvWithPlatformSemantics(inputOptions.env ?? process.env),
  };
  options.env.MAX_STATE_DIR = resolveStateDir(options.env);
  const pathname = resolveMaxAgentSqlitePath(options);
  options.path = pathname;
  const preparation = waitForAgentDatabaseWriteAdmission(options.agentId, {
    env: options.env,
    signal,
  });
  if (preparation) {
    await preparation;
  }
  const run = async (database: MaxAgentDatabase): Promise<T> => {
    const { identity, birthtime } = readMaxAgentDatabaseIdentity(database);
    assertExistingDatabaseIdentity(pathname, `file:${identity}`, birthtime);
    const result = operation(database);
    if (isPromiseLike(result)) {
      await result;
      throw new Error("Agent database write callbacks must remain synchronous");
    }
    return result;
  };
  return runMaxAgentWriteAdmission(
    options,
    async (_identity, assertCurrent) => {
      if (!expectedDatabase) {
        return await withMaxAgentDatabaseRuntime(options, run, assertCurrent);
      }
      const database = getMaxAgentDatabaseIfOpen(options);
      if (!database || database.db !== expectedDatabase || !expectedDatabase.isOpen) {
        throw new Error("Borrowed agent database closed or changed before write admission");
      }
      const release = retainAgentDatabase(expectedDatabase);
      try {
        return await run(database);
      } finally {
        release();
      }
    },
    true,
    undefined,
    signal,
  );
}
