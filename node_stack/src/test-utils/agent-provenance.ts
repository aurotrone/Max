import { hasErrnoCode } from "../infra/errno.js";
import { normalizeAgentId } from "../routing/session-key.js";
import {
  readAgentProvenanceBatchInDatabase,
  recordAgentProvenanceInDatabase,
} from "../state/agent-provenance.kernel.js";
import { ensureAgentProvenanceSchema } from "../state/agent-provenance.schema.js";
import type { AgentCreatedVia, AgentProvenance } from "../state/agent-provenance.types.js";
import { withExistingMaxStateDatabaseCurrentReadOnly } from "../state/max-state-db-readonly.js";
import {
  runMaxStateWriteTransaction,
  type MaxStateDatabaseOptions,
} from "../state/max-state-db.js";

export function seedAgentProvenance(
  agentId: string,
  provenance: { createdVia: AgentCreatedVia; creatorAgentId?: string },
  options: MaxStateDatabaseOptions & { nowMs?: number } = {},
): void {
  ensureAgentProvenanceSchema(options);
  runMaxStateWriteTransaction(
    ({ db }) =>
      recordAgentProvenanceInDatabase(db, {
        agentId: normalizeAgentId(agentId),
        createdVia: provenance.createdVia,
        creatorAgentId: provenance.creatorAgentId
          ? normalizeAgentId(provenance.creatorAgentId)
          : null,
        createdAtMs: options.nowMs ?? Date.now(),
      }),
    options,
  );
}

export function readAgentProvenance(
  agentId: string,
  options: MaxStateDatabaseOptions = {},
): AgentProvenance | undefined {
  return withExistingMaxStateDatabaseCurrentReadOnly(({ db }) => {
    try {
      return readAgentProvenanceBatchInDatabase(db, [agentId])[0];
    } catch (error) {
      if (
        error instanceof Error &&
        hasErrnoCode(error, "ERR_SQLITE_ERROR") &&
        error.message === "no such table: agent_provenance"
      ) {
        return undefined;
      }
      throw error;
    }
  }, options);
}
