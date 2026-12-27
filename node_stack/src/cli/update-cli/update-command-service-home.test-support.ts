import fs from "node:fs/promises";
import path from "node:path";
import { expect, vi } from "vitest";
import * as openAuroTmp from "../../infra/tmp-max-dir.js";
import { resolveManagedUpdateLeaseDatabasePath } from "../../infra/update-managed-service-handoff-lease.js";
import { withTestDir } from "../../test-helpers/temp-dir.js";
import { withEnvAsync } from "../../test-utils/env.js";

export async function withServiceHome(run: (home: string) => Promise<void>): Promise<void> {
  await withTestDir({ prefix: "max-update-service-" }, async (home) => {
    const temporary = vi.spyOn(openAuroTmp, "resolvePreferredMaxTmpDir").mockReturnValue(home);
    try {
      const databasePath = resolveManagedUpdateLeaseDatabasePath();
      expect(databasePath).toBe(path.join(home, "managed-update-handoffs.sqlite"));
      expect(await fs.realpath(path.dirname(databasePath))).toBe(home);
      await withEnvAsync(
        {
          HOME: home,
          USERPROFILE: home,
          APPDATA: path.join(home, "AppData"),
          MAX_GATEWAY_PORT: undefined,
          MAX_HOME: undefined,
          MAX_STATE_DIR: undefined,
          MAX_CONFIG_PATH: undefined,
          MAX_PROFILE: undefined,
          MAX_SUPERVISOR_MODE: undefined,
          MAX_SERVICE_MARKER: undefined,
          MAX_SERVICE_KIND: undefined,
        },
        () => run(home),
      );
    } finally {
      temporary.mockRestore();
    }
  });
}
