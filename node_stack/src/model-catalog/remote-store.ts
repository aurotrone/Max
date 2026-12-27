import { readRemoteModelCatalogReceipt } from "../state/config-machine-state-row.js";
import {
  executeExistingMaxStateRead,
  isArtifactPreservingStateRead,
  withArtifactPreservingStateReads,
} from "../state/max-state-db-readonly.js";
import type { MaxStateWorkerContext } from "../state/max-state-worker-context.types.js";
import type {
  RemoteModelCatalogSnapshot,
  RemoteModelCatalogStoreRow,
} from "./remote-store.read.worker.js";

export type { RemoteModelCatalogSnapshot } from "./remote-store.read.worker.js";

export type RemoteModelCatalogWriteResult =
  | { status: "written" }
  | { status: "retained-newer"; row: RemoteModelCatalogStoreRow };

const snapshots = new WeakMap<
  object,
  Map<
    MaxStateWorkerContext["databaseEngineSelection"],
    { row: RemoteModelCatalogStoreRow | undefined }
  >
>();

export async function readRemoteModelCatalogAsync(
  context: MaxStateWorkerContext,
): Promise<RemoteModelCatalogStoreRow | undefined> {
  const artifactPreservingReadOnly = isArtifactPreservingStateRead();
  const receipt =
    !artifactPreservingReadOnly &&
    !context.artifactPreservingReads &&
    !context.maintenanceScope &&
    !context.existingSchemaPath
      ? readRemoteModelCatalogReceipt(context.admission.databasePath)
      : undefined;
  const cached = receipt && snapshots.get(receipt)?.get(context.databaseEngineSelection);
  if (cached) {
    context.admission.assertCurrent();
    return cached.row && { ...cached.row };
  }
  const read = () =>
    executeExistingMaxStateRead(
      { path: context.admission.databasePath, env: context.environment },
      { type: "modelCatalog.remote.read", input: undefined },
      { context, current: true },
    );
  const result = await (context.artifactPreservingReads && !artifactPreservingReadOnly
    ? withArtifactPreservingStateReads(read)
    : read());
  const row = result?.row;
  if (receipt) {
    const selected = snapshots.get(receipt) ?? new Map();
    selected.set(context.databaseEngineSelection, { row: row && { ...row } });
    snapshots.set(receipt, selected);
  }
  return row;
}

export type RemoteModelCatalogCheck = {
  expected: Pick<
    RemoteModelCatalogStoreRow,
    "source_url" | "generated_at" | "etag" | "last_modified"
  >;
  etag?: string | null;
  lastModified?: string | null;
};

export async function writeRemoteModelCatalogAsync(
  row: RemoteModelCatalogSnapshot,
  context: MaxStateWorkerContext,
): Promise<RemoteModelCatalogWriteResult> {
  const input = { ...row };
  const { runMaxStateWorkerOperation } =
    await import("../state/max-state-worker-store.js");
  const { createSqliteWorkerWriteAdmission } = await import("../infra/sqlite-worker-store.js");
  return runMaxStateWorkerOperation(
    context,
    (scope) => scope.execute({ type: "modelCatalog.remote.write", input }),
    {
      createAdmission: createSqliteWorkerWriteAdmission(
        () => context.admission.assertCurrent(),
        [context.admission.databasePath],
      ),
    },
  );
}

export async function markRemoteModelCatalogCheckedAsync(
  checkedAt: number,
  metadata: RemoteModelCatalogCheck,
  context: MaxStateWorkerContext,
): Promise<boolean> {
  const input = {
    checkedAt,
    metadata: {
      ...metadata,
      expected: {
        source_url: metadata.expected.source_url,
        generated_at: metadata.expected.generated_at,
        etag: metadata.expected.etag,
        last_modified: metadata.expected.last_modified,
      },
    },
  };
  const { runMaxStateWorkerOperation } =
    await import("../state/max-state-worker-store.js");
  const { createSqliteWorkerWriteAdmission } = await import("../infra/sqlite-worker-store.js");
  return runMaxStateWorkerOperation(
    context,
    (scope) => scope.execute({ type: "modelCatalog.remote.markChecked", input }),
    {
      createAdmission: createSqliteWorkerWriteAdmission(
        () => context.admission.assertCurrent(),
        [context.admission.databasePath],
      ),
    },
  );
}
