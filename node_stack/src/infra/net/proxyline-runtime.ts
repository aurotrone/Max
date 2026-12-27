import { createRequire } from "node:module";

export function loadProxyline(): typeof import("@max/proxyline") {
  const require = createRequire(import.meta.url);
  // SAFETY: The pinned package's public root is described by this import type.
  return require("@max/proxyline") as typeof import("@max/proxyline");
}
