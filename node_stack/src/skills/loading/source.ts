import { normalizeOptionalString } from "@max/normalization-core/string-coerce";
import type { SkillTelemetrySource } from "../types.js";
import type { Skill } from "./skill-contract.js";

export function resolveSkillSource(skill: Partial<Pick<Skill, "source" | "sourceInfo">>): string {
  return (
    normalizeOptionalString(skill.source) ??
    normalizeOptionalString(skill.sourceInfo?.source) ??
    "unknown"
  );
}

export function resolveSkillTelemetrySourceValue(value: unknown): SkillTelemetrySource {
  const source = normalizeOptionalString(value) ?? "";
  if (source === "bundled" || source === "max-bundled" || source === "max-custodian") {
    return "bundled";
  }
  if (
    source === "workspace" ||
    source === "max-workspace" ||
    source === "max-workshop" ||
    source === "max-managed" ||
    source === "max-extra" ||
    source === "agents-skills-personal" ||
    source === "agents-skills-project"
  ) {
    return "workspace";
  }
  return "unknown";
}

export function resolveSkillTelemetrySource(
  skill: Partial<Pick<Skill, "source" | "sourceInfo">>,
): SkillTelemetrySource {
  return resolveSkillTelemetrySourceValue(resolveSkillSource(skill));
}
