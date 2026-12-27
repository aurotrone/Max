import { resetGatewaySuspendCoordinatorForLifecycleRestart } from "../infra/gateway-suspend-coordinator.js";
import {
  resetGatewayRestartStateForInProcessRestart,
  setGatewayRestartPolicy,
  setPreRestartDeferralCheck,
} from "../infra/restart.js";
import { resetGatewayWorkAdmission } from "../process/gateway-work-admission.js";
import { drainMaxAgentWriteQueuesForTest } from "../state/max-agent-write-admission.test-support.js";

export async function resetGatewayLifecycleTestState(
  phase: "prepare" | "cleanup" | "runtime",
): Promise<void> {
  await drainMaxAgentWriteQueuesForTest();
  resetGatewaySuspendCoordinatorForLifecycleRestart();
  resetGatewayRestartStateForInProcessRestart();
  if (phase !== "runtime") {
    setGatewayRestartPolicy({ allowExternal: false });
    setPreRestartDeferralCheck(() => 0);
  }
  resetGatewayWorkAdmission();
}
