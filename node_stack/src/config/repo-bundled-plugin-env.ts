import os from "node:os";
import path from "node:path";

export function resolveRepoBundledPluginEnv(bundledPluginsDir: string): NodeJS.ProcessEnv {
  return {
    ...process.env,
    MAX_STATE_DIR: path.join(os.tmpdir(), "max-repo-bundled-plugin-state"),
    MAX_BUNDLED_PLUGINS_DIR: bundledPluginsDir,
  };
}
