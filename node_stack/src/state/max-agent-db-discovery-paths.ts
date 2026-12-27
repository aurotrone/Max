import path from "node:path";
import {
  resolveIncognitoMaxAgentSqlitePath,
  resolveMaxAgentSqlitePath,
} from "./max-agent-db.paths.js";

export function resolveMaxAgentDatabaseDiscoveryPaths(params: {
  agentDir: string;
  agentId: string;
  env: NodeJS.ProcessEnv;
}): string[] {
  return [
    resolveMaxAgentSqlitePath(params),
    resolveIncognitoMaxAgentSqlitePath(params),
  ].map((pathname) => path.join(params.agentDir, path.basename(pathname)));
}
