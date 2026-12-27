import type { MaxStateLeaseIdentity } from "../state/max-state-lease.types.js";
import type { PluginSourceSnapshotDescriptor } from "./plugin-source-snapshot.types.js";

export type PluginSnapshotCandidateOperation = {
  "plugins.metadata.index.snapshotCandidates": {
    input: {
      identity: MaxStateLeaseIdentity;
      operation: "read" | "retain" | "release";
      candidates: PluginSourceSnapshotDescriptor[];
    };
    output: PluginSourceSnapshotDescriptor[];
  };
};
