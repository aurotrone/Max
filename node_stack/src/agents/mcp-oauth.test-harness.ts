import path from "node:path";
import { withTempHome as withBaseTempHome } from "max/plugin-sdk/test-env";
import {
  closeMaxStateDatabaseAsync,
  closeMaxStateDatabaseForTest,
} from "../state/max-state-db.js";
import { requesterMcpOAuthIdentity } from "./mcp-oauth-identity.js";

const REQUESTER_SCOPE = { messageChannel: "telegram", agentAccountId: "bot" } as const;

export function requesterIdentity(
  serverName: string,
  serverUrl: string,
  requesterSenderId: string,
) {
  return requesterMcpOAuthIdentity(serverName, serverUrl, {
    ...REQUESTER_SCOPE,
    requesterSenderId,
  });
}

export async function withTempHome<T>(
  run: (home: string) => T | Promise<T>,
  options: Parameters<typeof withBaseTempHome>[1],
): Promise<T> {
  return withBaseTempHome(async (home) => {
    const previousStateDir = process.env.MAX_STATE_DIR;
    process.env.MAX_STATE_DIR = path.join(home, ".max");
    await closeMaxStateDatabaseAsync();
    closeMaxStateDatabaseForTest();
    try {
      return await run(home);
    } finally {
      await closeMaxStateDatabaseAsync();
      closeMaxStateDatabaseForTest();
      if (previousStateDir === undefined) {
        delete process.env.MAX_STATE_DIR;
      } else {
        process.env.MAX_STATE_DIR = previousStateDir;
      }
    }
  }, options);
}

export function withMcpOAuthTempHome<T>(run: (home: string) => T | Promise<T>, prefix: string) {
  return withTempHome(run, {
    prefix,
    skipSessionCleanup: true,
    env: { MAX_CONFIG_PATH: undefined, MAX_STATE_DIR: undefined },
  });
}
