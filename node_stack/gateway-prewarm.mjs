import { flushCompileCache } from "node:module";
import { fileURLToPath } from "node:url";
import { resolveMaxCliRespawn } from "./cli-invocation.mjs";
import {
  enableMaxCompileCache,
  resolveMaxCompileCacheDirectory,
  resolveMaxCompileCacheRespawnEnv,
} from "./node-compile-cache.mjs";

const directory = resolveMaxCompileCacheDirectory({
  installRoot: fileURLToPath(new URL(".", import.meta.url)),
  prewarm: true,
});
const respawnEnv = resolveMaxCompileCacheRespawnEnv({ directory });
if (respawnEnv) {
  const { runRespawnedChild } = await import("./node-runtime-recovery.mjs");
  await runRespawnedChild(
    resolveMaxCliRespawn({
      entryPath: fileURLToPath(import.meta.url),
      execArgv: [],
      args: [],
      env: respawnEnv,
    }),
  );
} else if (directory) {
  enableMaxCompileCache({ directory });
  // Import only: do not start a Gateway or read its configuration/state.
  await import("./dist/gateway-prewarm.js");
  flushCompileCache();
}
