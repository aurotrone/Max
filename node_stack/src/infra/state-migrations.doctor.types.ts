import type { MaxConfigWithLegacyRoster } from "../config/legacy.roster.js";
import type { MaxConfig } from "../config/types.max.js";
import type { PreparedLegacySessionSurfaces } from "../plugins/legacy-session-surfaces.types.js";
import type { PreparedAgentDatabaseMigrationDiscovery } from "./state-migrations.media-persistence-targets.js";
import type {
  LegacyStateMigrationInvocationPurpose,
  LegacyStateMigrationStepReceipt,
  MigrationLogger,
} from "./state-migrations.types.js";

export type AutoMigrateLegacyStateParams = {
  cfg: MaxConfigWithLegacyRoster;
  sourceConfigBeforeMigrations?: MaxConfigWithLegacyRoster;
  invocationPurpose?: LegacyStateMigrationInvocationPurpose;
  integrityCheck?: "quick" | "full";
  inspectedSessionEntryPaths?: readonly string[];
  agentDatabaseMigrationDiscovery?: PreparedAgentDatabaseMigrationDiscovery;
  pluginDoctorConfig?: MaxConfig;
  configIncludedPaths?: readonly string[];
  env?: NodeJS.ProcessEnv;
  homedir?: () => string;
  log?: MigrationLogger;
  now?: () => number;
  doctorOnlyStateMigrations?: boolean;
  skipCorruptAgentStores?: boolean;
  legacySessionSurfaces?: PreparedLegacySessionSurfaces;
  onStepReceipt?: (receipt: LegacyStateMigrationStepReceipt) => void;
  beforeWorkspaceStateMigration?: (config: MaxConfig) => Promise<void>;
};
