import path from "node:path";
import { statIfExists } from "../infra/path-existence.js";
import { createSubsystemLogger } from "../logging/subsystem.js";
import type { MaxStateDatabaseOptions } from "../state/max-state-db.js";
import { captureMaxStateWorkerContext } from "../state/max-state-worker-context.js";
import type { ProjectRegistryIdentity } from "./project-registry.types.js";

const log = createSubsystemLogger("projects/clone-history");

export async function warnIfProjectCloneShallow(
  repoRoot: string,
  options: Pick<MaxStateDatabaseOptions, "path" | "env"> & {
    commonDir?: string;
    source?: ProjectRegistryIdentity["source"];
  },
): Promise<void> {
  if (options.source && options.source !== "cloned") {
    return;
  }
  try {
    if (
      !(await statIfExists(path.join(options.commonDir ?? path.join(repoRoot, ".git"), "shallow")))
    ) {
      return;
    }
    if (!options.source) {
      const context = captureMaxStateWorkerContext(options);
      const { executeMaxStateWorker } =
        await import("../state/max-state-worker-store.js");
      if (
        !(await executeMaxStateWorker(context, {
          type: "projects.findByRoot",
          input: { repoRoot, source: "cloned" },
        }))
      ) {
        return;
      }
    }
    log.warn(
      `Managed project clone ${repoRoot} has shallow history; continuing without repair. Run max doctor --fix during a maintenance window to restore full history while retaining blob:none.`,
    );
  } catch (error) {
    log.warn(
      `Could not inspect clone history at ${repoRoot}; continuing. Run max doctor to diagnose.`,
      { error: String(error) },
    );
  }
}
