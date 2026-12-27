import { closeMaxStateDatabaseForTest } from "max/plugin-sdk/channel-ingress-test-runtime";
import { closeMaxStateDatabaseAsync } from "max/plugin-sdk/sqlite-runtime-testing";
import { botOpenIds } from "./monitor.state.js";

export async function cleanupFeishuMonitorStateForTests(): Promise<void> {
  botOpenIds.clear();
  await closeMaxStateDatabaseAsync();
  closeMaxStateDatabaseForTest();
}
