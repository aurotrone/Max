import type { MaxConfig } from "../config/types.max.js";
import type { ScheduledOccurrence } from "./scheduled-occurrence.js";
import type { CronStoredJob } from "./types.js";

export async function admitEventOccurrence(params: {
  cfg: MaxConfig;
  job: CronStoredJob;
  agentId: string;
  ingressBoundary?: string;
}): Promise<ScheduledOccurrence> {
  const { admitScheduledOccurrence } = await import("./execution-context-admission.js");
  return await admitScheduledOccurrence({ ...params, trigger: "event" });
}
