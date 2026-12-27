import { assertMaxStateDatabaseOwner } from "../state/max-state-db-maintenance.js";
import {
  withExistingMaxStateDatabaseArtifactPreservingReadOnly,
  withExistingMaxStateDatabaseReadOnly,
} from "../state/max-state-db-readonly.js";
import type { WorkerOperationContext } from "../state/worker-operation-registry.js";
import { readTemplateInstallSchemaVersionRows } from "./provenance-runtime-read.kernel.js";

export const templateInstallSchemaOperations = {
  "templates.install-schema-versions": (
    input: { artifactPreservingReadOnly: boolean },
    context: WorkerOperationContext,
  ) => {
    const read = input.artifactPreservingReadOnly
      ? withExistingMaxStateDatabaseArtifactPreservingReadOnly
      : withExistingMaxStateDatabaseReadOnly;
    return read(({ db, path: pathname }) => {
      assertMaxStateDatabaseOwner(db, { pathname });
      return readTemplateInstallSchemaVersionRows(db);
    }, context.stateOptions());
  },
};
