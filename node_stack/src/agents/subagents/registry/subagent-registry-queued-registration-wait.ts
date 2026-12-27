import { getGatewayRestartDrainSignal } from "../../../process/gateway-work-admission.js";
import { getAsyncWorkSignal } from "../../../shared/async-work-scope.js";
import {
  registerMaxStateDatabaseAsyncResource,
  registerMaxStateDatabaseLifecycleListener,
} from "../../../state/max-state-db-cache.js";
import type { MaxStateWorkerContext } from "../../../state/max-state-worker-context.types.js";
import { subscribeSubagentRunChanges } from "./subagent-registry-publication.js";

export async function waitForQueuedSubagentClaim(params: {
  assertCurrent: () => void;
  admission: MaxStateWorkerContext["admission"];
  pending: () => boolean;
}): Promise<void> {
  const stops: Array<() => void> = [];
  const signals = [getAsyncWorkSignal(), getGatewayRestartDrainSignal()].filter(
    (signal): signal is AbortSignal => signal !== undefined,
  );
  try {
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const check = () => {
        if (settled) {
          return;
        }
        try {
          for (const signal of signals) {
            signal.throwIfAborted();
          }
          params.assertCurrent();
          if (!params.pending()) {
            settled = true;
            resolve();
          }
        } catch (error) {
          settled = true;
          reject(
            error instanceof Error
              ? error
              : new Error("Queued registration claim wait failed", { cause: error }),
          );
        }
      };
      stops.push(
        registerMaxStateDatabaseAsyncResource({
          admission: params.admission,
          close: async () => {
            if (!settled) {
              settled = true;
              reject(new Error("Queued registration registry was retired during claim wait"));
            }
          },
        }),
      );
      stops.push(subscribeSubagentRunChanges("persistence", check));
      stops.push(registerMaxStateDatabaseLifecycleListener(check));
      for (const signal of signals) {
        signal.addEventListener("abort", check, { once: true });
        stops.push(() => signal.removeEventListener("abort", check));
      }
      check();
    });
  } finally {
    for (const stop of stops) {
      stop();
    }
  }
}
