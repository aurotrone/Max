import { vi } from "vitest";
import { closeMaxStateDatabaseForTest } from "../../state/max-state-db.js";

export function cleanupUpdateCommandTest() {
  closeMaxStateDatabaseForTest();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
}
