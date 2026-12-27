import {
  withArtifactPreservingStateReads,
  withMaxStateDatabaseReadSnapshot,
} from "./max-state-db-readonly.js";

export function withArtifactPreservingStateSnapshot<T>(
  signal: AbortSignal,
  operation: () => Promise<T>,
): Promise<T> {
  return withArtifactPreservingStateReads(() =>
    withMaxStateDatabaseReadSnapshot(operation, { lazy: true, signal, preferLiveOwner: true }),
  );
}
