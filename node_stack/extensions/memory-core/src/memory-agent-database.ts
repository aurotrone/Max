import { resolveMaxAgentSqlitePath } from "max/plugin-sdk/sqlite-runtime";
import { resolveStateDir } from "max/plugin-sdk/state-paths";

export function captureMemoryAgentDatabaseOptions(
  agentId: string,
  source: NodeJS.ProcessEnv = process.env,
) {
  const env = { ...source, MAX_STATE_DIR: resolveStateDir(source) };
  return { agentId, env, path: resolveMaxAgentSqlitePath({ agentId, env }) };
}

export function captureMemoryAgentReadTarget(
  options: Parameters<typeof resolveMaxAgentSqlitePath>[0],
) {
  return {
    agentId: options.agentId,
    databasePath: resolveMaxAgentSqlitePath(options),
    stateDir: resolveStateDir(options.env),
  };
}
