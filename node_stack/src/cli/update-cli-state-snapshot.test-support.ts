import {
  closeMaxStateDatabaseForTest,
  openMaxStateDatabase,
} from "../state/max-state-db.js";

export function initializeExistingUpdateProfile(env: NodeJS.ProcessEnv = process.env): void {
  openMaxStateDatabase({ env });
  closeMaxStateDatabaseForTest();
}
