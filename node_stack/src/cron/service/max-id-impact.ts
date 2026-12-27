import {
  sameScheduleLineage,
  type ScheduleLineage,
} from "../../gateway/max-id/schedule-lineage.js";
import {
  decodeGatewayOperatorRecoverySource,
  type OperatorRunRecoverySnapshot,
} from "../../gateway/operator-run-recovery-source.codec.js";
import type { CronStoredJob } from "../types.js";
import { isJobEnabled } from "./jobs-scheduling.js";

export type MaxIdScheduleLineage = ScheduleLineage;
export type ScheduledWorkImpact = (
  lineage: MaxIdScheduleLineage,
) => { enabled: number; disabled: number } | null;

function cronStreamRequester(job: CronStoredJob) {
  const source = job.streamSandbox?.operatorSource ?? job.streamOperatorSource;
  if (!source || !("kind" in source)) {
    return source;
  }
  return source.kind === "gateway" ? source.snapshot : source;
}

export function requiresCronRecreation(job: CronStoredJob) {
  return Boolean(job.streamSandbox);
}

export function suspendedCronProfile(job: CronStoredJob) {
  if (!job.openAuroIdSuspension) {
    return undefined;
  }
  const stream = cronStreamRequester(job);
  const streamProfile = stream && !("kind" in stream) ? stream.profileId : undefined;
  const profile = job.operatorSource?.source.snapshot.profileId ?? streamProfile;
  if (
    (streamProfile && streamProfile !== profile) ||
    (job.ownerProfileId && job.ownerProfileId !== profile)
  ) {
    return undefined;
  }
  return profile;
}

export function matchesMaxIdJob(job: CronStoredJob, lineage: MaxIdScheduleLineage) {
  function matches(snapshot: OperatorRunRecoverySnapshot) {
    const authority = snapshot.maxIdPrincipal?.authority;
    if (authority) {
      return sameScheduleLineage(authority, lineage);
    }
    return snapshot.authPolicy?.browserOrigin?.maxIdTunnel ? null : false;
  }
  function matchesExecution() {
    if (job.operatorSource === undefined) {
      return job.requiresOperatorSource ? null : false;
    }
    try {
      return matches(decodeGatewayOperatorRecoverySource(job.operatorSource.source).snapshot);
    } catch {
      return null;
    }
  }
  function matchesStream() {
    const source = cronStreamRequester(job);
    if (!source) {
      return job.schedule.kind === "stream" ? null : false;
    }
    if (!("kind" in source)) {
      return matches(source);
    }
    return source.kind === "unavailable" ? null : false;
  }
  const execution = matchesExecution();
  const stream = matchesStream();
  return execution || stream ? true : execution === null || stream === null ? null : false;
}

export function blockedByMaxIdReset(
  state: import("./state.js").CronServiceState,
  current: CronStoredJob,
  queued?: CronStoredJob,
) {
  if (current.openAuroIdSuspension || queued?.openAuroIdSuspension) {
    return true;
  }
  const lineage = state.deps.retiringMaxIdLineage?.();
  return (
    lineage !== undefined &&
    (matchesMaxIdJob(current, lineage) !== false ||
      (queued !== undefined && matchesMaxIdJob(queued, lineage) !== false))
  );
}

export function countMaxIdJobs(
  jobs: readonly CronStoredJob[],
  lineage: MaxIdScheduleLineage,
) {
  const counts = { enabled: 0, disabled: 0 };
  for (const job of jobs) {
    const affected = matchesMaxIdJob(job, lineage);
    if (affected === null) {
      return null;
    }
    if (affected) {
      counts[isJobEnabled(job) ? "enabled" : "disabled"]++;
    }
  }
  return counts;
}
