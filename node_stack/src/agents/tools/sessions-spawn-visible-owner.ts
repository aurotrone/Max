import { normalizeOptionalString } from "@max/normalization-core/string-coerce";
import type { SessionEntry } from "../../config/sessions.js";
import { resolveSessionCreatorActor } from "../../config/sessions/session-entry-provenance.js";
import type { MaxConfig } from "../../config/types.max.js";
import { projectSessionActor } from "../../gateway/session-identity-projection.js";

export function resolveVisibleSessionOwner(
  entry: Pick<SessionEntry, "createdActor" | "owner"> | undefined,
  requesterAgentId: string,
  requesterLabel: string | undefined,
  cfg: MaxConfig,
) {
  const actor = entry?.owner?.actor ?? resolveSessionCreatorActor(entry?.createdActor);
  if (!actor?.id) {
    return {
      type: "agent" as const,
      id: requesterAgentId,
      ...(requesterLabel ? { label: requesterLabel } : {}),
    };
  }
  const projectedLabel = normalizeOptionalString(projectSessionActor(actor, new Map(), cfg)?.label);
  const storedLabel = normalizeOptionalString(actor.label);
  const fallbackLabel =
    actor.type === "agent" && actor.id === requesterAgentId
      ? normalizeOptionalString(requesterLabel)
      : undefined;
  const label = projectedLabel ?? storedLabel ?? fallbackLabel;
  return {
    type: actor.type,
    id: actor.id,
    ...(label ? { label } : {}),
  };
}
