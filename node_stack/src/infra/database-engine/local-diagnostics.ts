import { resolveQuarantineStorePath } from "../../state/max-state-db.paths.js";
import { listDatabaseEngineStores } from "./registry.js";
import type { DatabaseEngineFamily } from "./types.js";

type DiagnosticOwner = {
  resolvePath: (env: NodeJS.ProcessEnv) => Promise<string | null>;
  resolveSchemaVersion?: () => Promise<number>;
};

const owners: Partial<Record<DatabaseEngineFamily, DiagnosticOwner>> = {
  quarantine: {
    async resolveSchemaVersion() {
      const { MAX_QUARANTINE_SCHEMA_VERSION } =
        await import("../../state/max-quarantine-store.js");
      return MAX_QUARANTINE_SCHEMA_VERSION;
    },
    async resolvePath(env) {
      return resolveQuarantineStorePath(env);
    },
  },
  "managed-update": {
    async resolvePath() {
      const { resolveManagedUpdateLeaseDatabasePath } =
        await import("../update-managed-service-handoff-lease.js");
      return resolveManagedUpdateLeaseDatabasePath();
    },
  },
  "package-activation": {
    async resolvePath() {
      const { resolveMaxPackageRoot } = await import("../max-root.js");
      const { resolvePackageActivationAnchor, resolvePackageActivationJournalPath } =
        await import("../package-update-activation-paths.js");
      const root = await resolveMaxPackageRoot({ moduleUrl: import.meta.url });
      return root
        ? resolvePackageActivationJournalPath(resolvePackageActivationAnchor(root))
        : null;
    },
  },
};

export function listLocalDatabaseDiagnosticStores() {
  return [
    ...listDatabaseEngineStores()
      .filter((store) => !store.postgres)
      .map((store) => {
        const owner = owners[store.id];
        if (!owner) {
          throw new Error(`No database diagnostics owner for ${store.id}`);
        }
        return {
          id: store.id,
          resolvePath: owner.resolvePath,
          resolveSchemaVersion: owner.resolveSchemaVersion,
        };
      }),
    {
      id: "credentials",
      async resolveSchemaVersion() {
        const { CLIENT_CREDENTIAL_SCHEMA_VERSION } = await import("../client-credential-schema.js");
        return CLIENT_CREDENTIAL_SCHEMA_VERSION;
      },
      async resolvePath(env: NodeJS.ProcessEnv) {
        const { resolveClientCredentialStorePath } = await import("../client-credential-paths.js");
        return resolveClientCredentialStorePath(env);
      },
    },
  ];
}
