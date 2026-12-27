import { vi } from "vitest";
import { closeMaxAgentDatabasesForTest } from "../state/max-agent-db.js";
import {
  closeMaxStateDatabaseAsync,
  closeMaxStateDatabaseForTest,
} from "../state/max-state-db.js";
import { tempDirs } from "./setup-inference-activate.test-support.js";

export async function resetSetupInferenceState() {
  closeMaxAgentDatabasesForTest();
  await closeMaxStateDatabaseAsync();
  closeMaxStateDatabaseForTest();
  tempDirs.cleanup();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
}
