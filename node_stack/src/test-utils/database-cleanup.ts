import {
  closeMaxStateDatabaseAsync,
  closeMaxStateDatabaseForTest,
} from "../state/max-state-db.js";

export async function closeStateDatabaseForTest(): Promise<void> {
  await closeMaxStateDatabaseAsync();
  closeMaxStateDatabaseForTest();
}

export async function closeDatabaseTestCohorts(
  closers: Iterable<() => void | Promise<void>>,
): Promise<void> {
  for (const close of closers) {
    await close();
  }
}
