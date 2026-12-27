import { resolveStateDir } from "../config/state-dir.js";
import { captureMaxStateWorkerContext } from "../state/max-state-worker-context.js";
import type { MaxStateWorkerContext } from "../state/max-state-worker-context.types.js";
import { isGatewayExternallySupervised } from "./gateway-supervision.js";

export type DeliveryQueueStateContext = {
  stateDir: string;
  workerContext: MaxStateWorkerContext;
  supervisorMode?: "external";
};

export function captureDeliveryQueueStateContext(stateDir?: string): DeliveryQueueStateContext {
  const env = resolveDeliveryQueueStateEnv(stateDir);
  return {
    workerContext: captureMaxStateWorkerContext({ env }),
    stateDir: resolveStateDir(env),
    ...(isGatewayExternallySupervised(process.env) ? { supervisorMode: "external" as const } : {}),
  };
}

export function resolveDeliveryQueueStateEnv(
  stateDir?: string,
  context?: DeliveryQueueStateContext,
): NodeJS.ProcessEnv {
  return context
    ? {
        ...process.env,
        MAX_STATE_DIR: context.stateDir,
        MAX_SUPERVISOR_MODE: context.supervisorMode,
      }
    : stateDir
      ? { ...process.env, MAX_STATE_DIR: stateDir }
      : process.env;
}
