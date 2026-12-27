import { createPluginRuntimeProcessEntrypoint } from "max/plugin-sdk/process-runtime";

export const codexHistoryWorkerEntrypoint = createPluginRuntimeProcessEntrypoint(
  "codexSessionHistory",
  import.meta.url,
);
