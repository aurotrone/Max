import type { MaxPluginApi } from "./plugin-api.types.js";
import type { MaxPluginConfigSchema } from "./plugin-config-schema.types.js";
import type { PluginKind } from "./plugin-kind.types.js";
import type {
  MaxPluginReloadRegistration,
  MaxPluginSecurityAuditCollector,
} from "./plugin-registration.types.js";
import type { MaxPluginNodeHostCommand } from "./types.node-host.js";

export type MaxPluginDefinition = {
  id?: string;
  name?: string;
  description?: string;
  version?: string;
  /**
   * @deprecated Declare exclusive plugin kind in `max.plugin.json` via
   * manifest `kind`. Runtime-exported `kind` is kept as a compatibility
   * fallback for older plugins and may require loading plugin runtime on
   * metadata-only command paths.
   */
  kind?: PluginKind | PluginKind[];
  configSchema?: MaxPluginConfigSchema;
  reload?: MaxPluginReloadRegistration;
  nodeHostCommands?: MaxPluginNodeHostCommand[];
  securityAuditCollectors?: MaxPluginSecurityAuditCollector[];
  register?: (api: MaxPluginApi) => void;
};

export type MaxPluginModule = MaxPluginDefinition | ((api: MaxPluginApi) => void);
