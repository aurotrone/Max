export type {
  DiagnosticEventMetadata,
  DiagnosticEventPayload,
} from "max/plugin-sdk/diagnostic-runtime";
export { isInternalDiagnosticEventMetadata } from "max/plugin-sdk/diagnostic-runtime";
export {
  emptyPluginConfigSchema,
  type MaxPluginApi,
  type MaxPluginHttpRouteHandler,
  type MaxPluginService,
  type MaxPluginServiceContext,
} from "max/plugin-sdk/plugin-entry";
export { redactSensitiveText } from "max/plugin-sdk/logging-core";

type PluginMetricsListener = Parameters<
  NonNullable<
    NonNullable<
      import("max/plugin-sdk/plugin-entry").MaxPluginServiceContext["internalDiagnostics"]
    >["onPluginMetrics"]
  >
>[0];
export type PluginMetricFamily = Parameters<PluginMetricsListener["record"]>[0];
