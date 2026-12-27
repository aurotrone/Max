import { withEngineStoreAdmission } from "../../infra/database-engine/admission-scope.js";
import { normalizeMainKey } from "../../routing/session-key.js";
import {
  MAX_AGENT_SCHEMA_VERSION,
  type MaxAgentDatabaseOptions,
} from "../../state/max-agent-db-contract.js";
import { withMaxAgentDatabaseReadOnly } from "../../state/max-agent-db-readonly.js";
import { readAgentDatabaseSchemaVersion } from "../../state/max-agent-db-schema-read.js";
import { readStoredCanonicalSessionMainKey } from "./session-canonical-key.js";

export function isCanonicalSqliteSessionMainKeyCurrent(
  options: MaxAgentDatabaseOptions,
  mainKey: string | undefined,
): boolean {
  const canonicalMainKey = normalizeMainKey(mainKey);
  const result = withEngineStoreAdmission(() =>
    withMaxAgentDatabaseReadOnly((database) => {
      if (readAgentDatabaseSchemaVersion(database.db) !== MAX_AGENT_SCHEMA_VERSION) {
        return false;
      }
      return readStoredCanonicalSessionMainKey(database, database.agentId) === canonicalMainKey;
    }, options),
  );
  return result.found && result.value;
}
