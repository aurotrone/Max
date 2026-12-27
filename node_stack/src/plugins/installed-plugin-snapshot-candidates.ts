import { runWithMaxStateLeaseWorker } from "../state/max-state-lease-worker-operation.js";
import { captureMaxStateWorkerContext } from "../state/max-state-worker-context.js";
import type { PluginMetadataLeaseContext } from "./plugin-lifecycle-lease.js";
import type { PluginSourceSnapshotDescriptor } from "./plugin-source-snapshot.types.js";

export async function updatePluginSnapshotCandidates(params: {
  stateDir: string;
  lease: PluginMetadataLeaseContext;
  operation: "read" | "retain" | "release";
  candidates?: readonly Omit<PluginSourceSnapshotDescriptor, "installedRevision">[];
}): Promise<PluginSourceSnapshotDescriptor[]> {
  const context = captureMaxStateWorkerContext({
    env: { ...process.env, MAX_STATE_DIR: params.stateDir },
  });
  return await runWithMaxStateLeaseWorker(
    params.lease.stateLease,
    context,
    (scope, identity) =>
      scope.execute({
        type: "plugins.metadata.index.snapshotCandidates",
        input: {
          identity,
          operation: params.operation,
          candidates: (params.candidates ?? []).map((entry) =>
            Object.assign({}, entry, { installedRevision: 0 }),
          ),
        },
      }),
    { assertCurrent: params.lease.assertCurrent, beforeCommit: params.lease.assertCurrent },
  );
}
