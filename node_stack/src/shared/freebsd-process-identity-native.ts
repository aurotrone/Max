import { createRequire } from "node:module";

declare const SEALED_RUNTIME_BUILD: boolean;

type IdentityModule = typeof import("@max/proc-safe/identity");
let identity: IdentityModule | undefined;

export function loadFreeBsdProcessIdentityNative(): typeof import("@max/proc-safe/identity") {
  if (typeof SEALED_RUNTIME_BUILD === "boolean" && SEALED_RUNTIME_BUILD) {
    throw new Error("FreeBSD process identity is unavailable in this sealed runtime");
  }
  if (!identity) {
    const require = createRequire(import.meta.url);
    // SAFETY: The installed public subpath owns the typed process identity API.
    identity = require("@max/proc-safe/identity") as IdentityModule;
  }
  return identity;
}
