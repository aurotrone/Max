import { backupGitCreateCommand } from "../commands/backup-git.js";
import { defaultRuntime } from "../runtime.js";
import { closeMaxAgentDatabasesAsync } from "../state/max-agent-db.js";
import { closeMaxStateDatabaseAsync } from "../state/max-state-db.js";

try {
  const agentId = process.argv[3];
  await backupGitCreateCommand(defaultRuntime, {
    repository: process.argv[2],
    ...(agentId ? { agents: [agentId] } : { all: true }),
    json: true,
  });
} finally {
  await closeMaxAgentDatabasesAsync();
  await closeMaxStateDatabaseAsync();
}
