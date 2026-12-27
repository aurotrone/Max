import { getEnvironmentData } from "node:worker_threads";
import type { MaxConfig } from "max/plugin-sdk/config-contracts";
import type { DatabaseEngineInput } from "max/plugin-sdk/database-engine-runtime";
import { vi } from "vitest";
import { createWorkboardSqliteKernel as createKernel } from "../sqlite-store-kernel.js";
import { createWorkboardSqliteStores as createStores } from "../sqlite-store.js";

// mock-isolation: Persistence tests receive a host-selected engine; core conformance proves boot resolution.
vi.mock("max/plugin-sdk/database-engine-runtime", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("max/plugin-sdk/database-engine-runtime")>();
  const { getEnvironmentData: readEnvironmentData } = await import("node:worker_threads");
  const connection = readEnvironmentData("max.test.workboard.connection");
  if (connection !== undefined && typeof connection !== "string") {
    throw new TypeError("Conformance PostgreSQL connection must be a string");
  }
  const input = connection === undefined ? undefined : { connection, schemaPrefix: "max" };
  return {
    ...actual,
    getDatabaseEngineInput: (family: Parameters<typeof actual.getDatabaseEngineInput>[0]) =>
      family === "workboard" ? input : actual.getDatabaseEngineInput(family),
  };
});

export function workboardTestConfig(): MaxConfig {
  const connection = getEnvironmentData("max.test.workboard.connection");
  if (connection === undefined) {
    return {};
  }
  if (typeof connection !== "string") {
    throw new TypeError("Conformance PostgreSQL connection must be a string");
  }
  return { database: { engine: "postgres", postgres: { connection } } };
}

export function workboardTestDatabaseInput(): DatabaseEngineInput {
  const config = workboardTestConfig();
  const connection = config.database?.postgres?.connection;
  if (config.database?.engine !== "postgres") {
    return undefined;
  }
  if (typeof connection !== "string") {
    throw new Error("Conformance kernel fixtures require a literal test connection");
  }
  return { connection, schemaPrefix: config.database.postgres?.schemaPrefix ?? "max" };
}

export function createWorkboardSqliteStores(options: Parameters<typeof createStores>[0]) {
  return createStores(options);
}

export function createWorkboardSqliteKernel(dbPath: string) {
  return createKernel(dbPath, undefined, workboardTestDatabaseInput());
}
