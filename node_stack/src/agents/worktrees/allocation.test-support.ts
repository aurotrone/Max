import { expect, vi } from "vitest";
import { createDeferredCore } from "../../shared/deferred.js";
import { runMaxStateWriteTransaction } from "../../state/max-state-db.js";
import * as heartbeatOwner from "../../state/max-state-lease-heartbeat.js";
import { releaseMaxStateLeaseInTransaction } from "../../state/max-state-lease-store.js";
import { WORKTREE_MUTATION_LEASE_SCOPE } from "./capacity-contract.js";

export function captureWorktreeMutationHeartbeat(): (worktreeId: string) => Promise<void> {
  const start = heartbeatOwner.startMaxStateLeaseHeartbeat;
  const heartbeats = new Map<
    string,
    {
      params: Parameters<typeof start>[0];
      heartbeat: ReturnType<typeof start>;
      lost: Promise<void>;
    }
  >();
  vi.spyOn(heartbeatOwner, "startMaxStateLeaseHeartbeat").mockImplementation((params) => {
    const lost = createDeferredCore();
    const heartbeat = start({
      ...params,
      onLost(error) {
        params.onLost(error);
        lost.resolve();
      },
    });
    if (params.identity.scope === WORKTREE_MUTATION_LEASE_SCOPE) {
      heartbeats.set(params.identity.key, { params, heartbeat, lost: lost.promise });
    }
    return heartbeat;
  });
  return async (worktreeId) => {
    const retained = heartbeats.get(worktreeId);
    if (!retained) {
      throw new Error(`Worktree mutation heartbeat is not live: ${worktreeId}`);
    }
    runMaxStateWriteTransaction(
      ({ db }) => releaseMaxStateLeaseInTransaction(db, retained.params.identity),
      { path: retained.params.path },
    );
    await expect(retained.heartbeat.verify()).rejects.toMatchObject({
      code: "MAX_STATE_LEASE_LOST",
    });
    await retained.lost;
  };
}
