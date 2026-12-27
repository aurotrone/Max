import { createPluginRuntimeProcessEntrypoint } from "max/plugin-sdk/process-runtime";

export const memoryStatsRuntimeEntrypoint = createPluginRuntimeProcessEntrypoint(
  "memoryStatsRuntime",
  import.meta.url,
);
