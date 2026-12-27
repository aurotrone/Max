import type { PersistedTemplateInstall } from "../templates/provenance-types.js";
import type { MaxStateLeaseIdentity } from "./max-state-lease.types.js";

export type AgentDeletionWorkerPredicate = {
  agentId: string;
  operationId: string;
  expectedTemplateInstall?: PersistedTemplateInstall | null;
};

export type AgentDeletionWorkerGuard = {
  lease: MaxStateLeaseIdentity;
  predicate: AgentDeletionWorkerPredicate;
};
