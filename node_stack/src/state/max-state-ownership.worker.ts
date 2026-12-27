import { routeLogsToStderr } from "../logging/console.js";
import type { MaxStateOwnershipWorkerReply } from "./max-state-ownership-worker.js";
import {
  inspectMaxStateOwnershipInProcess,
  type MaxExternalStateOwnership,
} from "./max-state-ownership.js";
import { encodeMaxStateWorkerError } from "./max-state-worker-error.js";

function inspect(databasePath: string | undefined): MaxStateOwnershipWorkerReply {
  try {
    if (!databasePath) {
      throw new Error("Shared-state ownership worker requires a database path");
    }
    const ownership: MaxExternalStateOwnership | null =
      inspectMaxStateOwnershipInProcess(databasePath);
    return { ok: true, ownershipJson: JSON.stringify(ownership) };
  } catch (error) {
    const workerError = encodeMaxStateWorkerError(error, { includeOrdinary: true });
    if (!workerError) {
      throw error;
    }
    return { ok: false, workerError };
  }
}

routeLogsToStderr();
process.stdout.write(JSON.stringify(inspect(process.argv[2])));
