import fs from "node:fs";
import path from "node:path";
import { afterEach, aroundEach, beforeAll, beforeEach, vi } from "vitest";
import { openNodeSqliteDatabase } from "../infra/node-sqlite.js";
import { withSqliteReadOnlyWorkerScope } from "../infra/sqlite-readonly-worker.js";
import {
  closeMaxAgentDatabaseByPathAsync,
  openMaxAgentDatabase,
  resolveMaxAgentSqlitePath,
} from "../state/max-agent-db.js";
import { removeCanonicalValidationFromHistoricalAgentFixture } from "../state/max-agent-db.test-support.js";
import { seedMaxAgentSchemaV21 } from "../state/max-agent-schema-v21.test-support.js";
import {
  closeMaxStateDatabaseByPathAsync,
  openMaxStateDatabase,
} from "../state/max-state-db.js";
import { resolveMaxStateSqlitePath } from "../state/max-state-db.paths.js";
import { captureFullEnv } from "../test-utils/env.js";
import { withMaxTestState } from "../test-utils/max-test-state.js";
import { mocks } from "./doctor-health.test-support.js";

export function useDoctorHealthFixture(currentAgentIds: readonly string[] = []) {
  let sharedStateTemplate: Buffer;
  let environment: ReturnType<typeof captureFullEnv>;
  const currentAgentTemplates = new Map<string, Buffer>();

  function materializeCurrentAgentDatabases(env: NodeJS.ProcessEnv) {
    for (const [agentId, bytes] of currentAgentTemplates) {
      const databasePath = resolveMaxAgentSqlitePath({ agentId, env });
      fs.mkdirSync(path.dirname(databasePath), { recursive: true });
      fs.writeFileSync(databasePath, bytes, { flag: "wx" });
    }
  }

  function materializeSharedStateDatabase(env: NodeJS.ProcessEnv) {
    const databasePath = resolveMaxStateSqlitePath(env);
    if (!fs.existsSync(databasePath)) {
      fs.mkdirSync(path.dirname(databasePath), { recursive: true });
      fs.writeFileSync(databasePath, sharedStateTemplate, { flag: "wx" });
    }
  }

  function openHistoricalAgentDatabase(options: {
    agentId: string;
    env: NodeJS.ProcessEnv;
    path?: string;
  }) {
    materializeSharedStateDatabase(options.env);
    openMaxStateDatabase({ env: options.env });
    const databasePath = resolveMaxAgentSqlitePath(options);
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
    const db = openNodeSqliteDatabase(databasePath);
    seedMaxAgentSchemaV21(db, options.agentId);
    removeCanonicalValidationFromHistoricalAgentFixture(db);
    db.exec(
      "DROP TABLE session_participants; PRAGMA user_version = 17; UPDATE schema_meta SET schema_version = 17;",
    );
    return { db, path: databasePath };
  }

  aroundEach((runTest) => withSqliteReadOnlyWorkerScope(runTest));
  afterEach(() => {
    vi.unstubAllEnvs();
    environment.restore();
  });

  beforeAll(async () => {
    await withMaxTestState({ scenario: "minimal" }, async (state) => {
      mocks.runtimeTmpDir.mockReturnValue(state.path("runtime"));
      const database = openMaxStateDatabase({ env: state.env });
      await closeMaxStateDatabaseByPathAsync(database.path);
      sharedStateTemplate = fs.readFileSync(database.path);
      for (const agentId of currentAgentIds) {
        const agent = openMaxAgentDatabase({ agentId, env: state.env });
        await closeMaxAgentDatabaseByPathAsync(agent.path, agentId);
        currentAgentTemplates.set(agentId, fs.readFileSync(agent.path));
      }
    });
  });

  beforeEach(() => {
    environment = captureFullEnv();
    vi.stubEnv("MAX_SERVICE_REPAIR_POLICY", undefined);
    mocks.config.mockReturnValue({});
    mocks.packageRoot.mockReturnValue(undefined);
    mocks.service.mockReset();
    mocks.probePortUsage.mockReset().mockResolvedValue("free");
    mocks.restartedHealthy = true;
    mocks.emulateNativeInstall = true;
    mocks.servicePlatform = undefined;
    mocks.taskDefinitelyStopped.mockReset().mockReturnValue(true);
    mocks.startupFallbackRuntime.mockReset().mockResolvedValue(null);
    mocks.outro.mockClear();
    mocks.lint.mockReset().mockResolvedValue(0);
    mocks.runContributions.mockReset().mockResolvedValue(undefined);
    mocks.writeUpdatePostInstallDoctorResult.mockClear();
  });

  return {
    materializeSharedStateDatabase,
    materializeCurrentAgentDatabases,
    openHistoricalAgentDatabase,
  };
}
