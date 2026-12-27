import { createMaxStateSchemaEnsurer } from "./max-state-feature-schema-ensure.js";

export const ensureAgentProvenanceSchema = createMaxStateSchemaEnsurer({
  table: "agent_provenance",
  operationLabel: "agent-provenance.schema.ensure",
});
