import { createSqliteWorkerWriteAdmission } from "../infra/sqlite-worker-store.js";
import { normalizeAgentId } from "../routing/session-key.js";
import { withAgentProvenancePublication } from "./agent-provenance-publication.js";
import type { AgentCreatedVia, AgentProvenance } from "./agent-provenance.types.js";
import { executeExistingMaxStateRead } from "./max-state-db-readonly.js";
import type { MaxStateDatabaseOptions } from "./max-state-db.js";
import { captureMaxStateWorkerContext } from "./max-state-worker-context.js";

export type { AgentCreatedVia, AgentProvenance } from "./agent-provenance.types.js";

type AgentProvenanceOptions = MaxStateDatabaseOptions & { nowMs?: number };

export async function recordAgentProvenance(
  agentId: string,
  provenance: { createdVia: AgentCreatedVia; creatorAgentId?: string },
  options: AgentProvenanceOptions = {},
): Promise<void> {
  const context = captureMaxStateWorkerContext({
    ...options,
    path: options.database?.path ?? options.path,
  });
  const input = {
    agentId: normalizeAgentId(agentId),
    createdVia: provenance.createdVia,
    creatorAgentId: provenance.creatorAgentId ? normalizeAgentId(provenance.creatorAgentId) : null,
    createdAtMs: options.nowMs ?? Date.now(),
  };
  const { runMaxStateWorkerOperation } = await import("./max-state-worker-store.js");
  await runMaxStateWorkerOperation(
    context,
    (scope) => scope.execute({ type: "agentProvenance.record", input }),
    {
      createAdmission: withAgentProvenancePublication(
        createSqliteWorkerWriteAdmission(context.admission.assertCurrent, [
          context.admission.databasePath,
        ]),
        context,
      ),
    },
  );
}

type AgentProvenanceReadOptions = Pick<MaxStateDatabaseOptions, "env" | "path">;
const DISPLAY_PROVENANCE_BATCH_SIZE = 256;

export async function readAgentProvenanceForDisplay(
  agentIds: readonly string[],
  options: AgentProvenanceReadOptions = {},
): Promise<AgentProvenance[]> {
  if (agentIds.length === 0) {
    return [];
  }
  const context = captureMaxStateWorkerContext(options);
  const requestedIds = agentIds.map(normalizeAgentId);
  const records: AgentProvenance[] = [];
  for (let offset = 0; offset < requestedIds.length; offset += DISPLAY_PROVENANCE_BATCH_SIZE) {
    const batch = await executeExistingMaxStateRead(
      { path: context.admission.databasePath, env: context.environment },
      {
        type: "agentProvenance.readBatch",
        input: { agentIds: requestedIds.slice(offset, offset + DISPLAY_PROVENANCE_BATCH_SIZE) },
      },
      { context, current: true },
    );
    context.admission.assertCurrent();
    records.push(...(batch?.records ?? []));
  }
  return records;
}

export async function listAgentProvenance(
  options: AgentProvenanceReadOptions = {},
): Promise<AgentProvenance[]> {
  const context = captureMaxStateWorkerContext(options);
  const reply = await executeExistingMaxStateRead(
    { path: context.admission.databasePath, env: context.environment },
    { type: "agentProvenance.list", input: undefined },
    { context, current: true },
  );
  context.admission.assertCurrent();
  return reply?.records ?? [];
}
