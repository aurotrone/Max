import type { MaxConfig } from "../config/types.max.js";
import type { SqliteSchemaIssue } from "../infra/sqlite-schema-contract.js";
import type { PreparedAgentDatabaseMigrationDiscovery } from "../infra/state-migrations.media-persistence-targets.js";
import type { AgentDatabaseAdmissionRefusal } from "./agent-database-admission.js";
import type { MaxSchemaVersions } from "./max-schema-versions.js";
import type { MaxStateSchemaReadAdmission } from "./max-state-db-contract.js";
import type { MaxExternalStateOwnership } from "./max-state-ownership.js";

export type AgentDatabasePreflightStats = {
  schemaProcessCount: number;
  schemaInspectionCount: number;
  schemaSnapshotCount: number;
  statePreflightMs?: number;
  agentPreflightMs?: number;
};

export type IncompatibleMaxDatabase = {
  kind: "agent" | "state";
  path: string;
  agentId?: string;
  foundVersion: number;
  supportedVersion: number;
  writerAppVersion?: string;
  readerFloor?: number;
};

export type IndeterminateMaxDatabase = {
  kind: "agent" | "state";
  path: string;
  reason: string;
  agentId?: string;
};

export type DeferredStateSchemaPublication = {
  kind: "state";
  path: string;
  foundVersion: number;
  contentVersion: number;
  runId?: string;
  publishAfterMs?: number | null;
  message: string;
};

export type MaxDatabaseSchemaPreflight = {
  incompatible: IncompatibleMaxDatabase[];
  indeterminate: IndeterminateMaxDatabase[];
  agentRefusals?: AgentDatabaseAdmissionRefusal[];
  pendingMigrations?: Omit<IncompatibleMaxDatabase, "writerAppVersion">[];
  readReadyAgentPaths?: string[];
  deferredSchemaPublications?: DeferredStateSchemaPublication[];
};

export type MaxStateSchemaPreflightResult = {
  databasePath: string;
  foundVersion: number | null;
  contentVersion?: number;
  deferredPublication?: DeferredStateSchemaPublication;
  issues: SqliteSchemaIssue[];
  ownership: MaxExternalStateOwnership | null;
  reason?: string;
  requiresWrite: boolean;
  schema: "max.state-schema-preflight.v1";
  status: "exact" | "startup-repairable" | "migration-required" | "incompatible" | "indeterminate";
  targetVersion: number;
};

export type MaxAgentSchemaPreflightResult = Omit<
  MaxStateSchemaPreflightResult,
  "schema" | "ownership" | "status"
> & {
  schema: "max.agent-schema-preflight.v1";
  agentId: string;
  status: "exact" | "incompatible" | "indeterminate";
};

export type MaxDatabaseSchemaPreflightOperation =
  | "doctor"
  | "gateway-restart"
  | "gateway-startup";

export type StartupStateSchemaReader = () =>
  | ReturnType<
      typeof import("./max-agent-schema-inspection-worker.js").createAgentSchemaInspectionWorker
    >
  | undefined;

export type MaxDatabasePreflightOptions = {
  takeStateSchemaReader?: StartupStateSchemaReader;
  env: NodeJS.ProcessEnv;
  onAgentDatabaseChecked?: (candidates: number) => Promise<void>;
  onAgentDatabaseDiscovery?: (prepared: PreparedAgentDatabaseMigrationDiscovery) => void;
  onAgentInspection?: (stats: AgentDatabasePreflightStats) => void;
  onRegisteredAgentDatabases?: (targets: readonly { agentId: string; path: string }[]) => void;
  scope?: "state";
  inspectStateInPlace?: true;
  preferStateWalRead?: boolean;
  signal?: AbortSignal;
  preserveSourceArtifacts?: boolean;
  skipCorruptAgentStores?: boolean;
  supportedVersions?: MaxSchemaVersions;
  verifyCurrentSchemaShape?: boolean;
  requireStartupMigrationReadiness?: boolean;
  reuseStartupSchemaPreparation?: boolean;
  configuredAgentDatabaseTargets?:
    | readonly { agentId: string; path: string }[]
    | ((
        registeredDatabases: readonly { agentId: string; path: string }[],
      ) => readonly { agentId: string; path: string }[]);
  configuredAgentDatabaseCandidatePaths?: readonly string[];
  nativeAgentDatabaseOwners?: ReadonlyMap<string, string | undefined>;
  inspectHeldAgentDatabaseTargets?: readonly { agentId: string; path: string }[];
  agentAdmissionConfig?: MaxConfig;
  openStateSchemaReadAdmission?: MaxStateSchemaReadAdmission;
};

export type MaxDatabaseReadinessOptions = {
  takeStateSchemaReader?: StartupStateSchemaReader;
  env: NodeJS.ProcessEnv;
  onAgentInspection?: (stats: AgentDatabasePreflightStats) => void;
  onRegisteredAgentDatabases?: MaxDatabasePreflightOptions["onRegisteredAgentDatabases"];
} & (
  | {
      operation: "doctor";
      configuredAgentDatabaseTargets: readonly { agentId: string; path: string }[];
      config?: MaxConfig;
      onDeferredSchemaPublication?: (publication: DeferredStateSchemaPublication) => void;
      onVerified?: (schemas: MaxDatabaseSchemaPreflight) => void;
    }
  | { operation: "gateway-restart"; config?: MaxConfig }
  | { operation: "gateway-startup"; config: MaxConfig }
);
