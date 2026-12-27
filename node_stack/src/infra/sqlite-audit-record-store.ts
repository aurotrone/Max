import {
  openMaxStateDatabase,
  runMaxStateWriteTransaction,
  type MaxStateDatabaseOptions,
} from "../state/max-state-db.js";
import type { EngineConnection } from "./sql-connection.js";
import {
  createSqliteAuditRecordKernel,
  prepareSqliteAuditRecord,
  type SqliteAuditRecordEntry,
} from "./sqlite-audit-record.kernel.js";

export function createSqliteAuditRecordStore<T>(
  options: MaxStateDatabaseOptions & { scope: string; maxEntries: number },
) {
  const scope = options.scope;
  const maxEntries = Math.max(1, Math.floor(options.maxEntries));
  const kernel = (database: EngineConnection) =>
    createSqliteAuditRecordKernel<T>(database, { scope, maxEntries });
  const prepare = (record: SqliteAuditRecordEntry<T>) => prepareSqliteAuditRecord(scope, record);
  return {
    upsert(key: string, value: T, createdAt = Date.now()): void {
      const record = prepare({ key, value, createdAt });
      runMaxStateWriteTransaction(({ db }) => kernel(db).upsert(record), options);
    },
    registerLegacyMany(records: readonly SqliteAuditRecordEntry<T>[]): void {
      const prepared = records.map(prepare);
      if (prepared.length === 0) {
        return;
      }
      runMaxStateWriteTransaction(
        ({ db }) => kernel(db).registerLegacyMany(prepared),
        options,
      );
    },
    entries() {
      return kernel(openMaxStateDatabase(options).db).entries();
    },
    latest(params: { limit: number; beforeSequence?: number }) {
      const limit = Math.max(0, Math.floor(params.limit));
      if (limit === 0) {
        return [];
      }
      return kernel(openMaxStateDatabase(options).db).latest({ ...params, limit });
    },
  };
}
