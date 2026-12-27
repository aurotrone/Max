import path from "node:path";

export function createBuildSmokeEnv(home: string, env: NodeJS.ProcessEnv = process.env) {
  const stateDir = path.join(home, ".max");
  return {
    ...env,
    HOME: home,
    USERPROFILE: home,
    MAX_HOME: home,
    MAX_STATE_DIR: stateDir,
    MAX_CONFIG_PATH: path.join(stateDir, "max.json"),
    XDG_CONFIG_HOME: path.join(home, ".config"),
    XDG_CACHE_HOME: path.join(home, ".cache"),
    XDG_DATA_HOME: path.join(home, ".local", "share"),
    XDG_STATE_HOME: path.join(home, ".local", "state"),
    XDG_RUNTIME_DIR: path.join(home, ".run"),
  };
}
