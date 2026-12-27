import { withExistingMaxStateDatabaseReadOnly } from "../state/max-state-db-readonly.js";
import type { MaxStateDatabaseOptions } from "../state/max-state-db.js";
import { modelCatalogReadOperations } from "./remote-store.read.worker.js";

export function readRemoteModelCatalog(options: MaxStateDatabaseOptions = {}) {
  return withExistingMaxStateDatabaseReadOnly(
    ({ db }) => modelCatalogReadOperations["modelCatalog.remote.read"](undefined, db).row,
    options,
  );
}
