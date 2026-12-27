import { createPluginRuntimeProcessEntrypoint } from "max/plugin-sdk/process-runtime";

export const codexCatalogPageWorkerEntrypoint = createPluginRuntimeProcessEntrypoint(
  "codexCatalogPage",
  import.meta.url,
);
