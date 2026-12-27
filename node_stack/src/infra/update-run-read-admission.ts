import type {
  MaxStateDatabaseOptions,
  MaxStateSchemaReadAdmission,
} from "../state/max-state-db-contract.js";
import { isStatePostgres } from "../state/max-state-db-engine.js";
import {
  withExistingMaxStateDatabaseArtifactPreservingReadOnly,
  withExistingMaxStateDatabaseCurrentReadOnly,
} from "../state/max-state-db-readonly.js";
import type { MaxStateReadOnlyDatabase } from "../state/max-state-read.types.js";
import { withEngineStoreAdmission } from "./database-engine/admission-scope.js";

export function withUpdateRunRead<T>(
  operation: (database: MaxStateReadOnlyDatabase) => T,
  options: MaxStateDatabaseOptions & { allowNativeRead?: true },
  schemaAdmission?: MaxStateSchemaReadAdmission,
): T | undefined {
  if (isStatePostgres()) {
    return withEngineStoreAdmission(() =>
      withExistingMaxStateDatabaseCurrentReadOnly(operation, options),
    );
  }
  const read = options.allowNativeRead
    ? withExistingMaxStateDatabaseCurrentReadOnly
    : withExistingMaxStateDatabaseArtifactPreservingReadOnly;
  return read(operation, options, schemaAdmission);
}
