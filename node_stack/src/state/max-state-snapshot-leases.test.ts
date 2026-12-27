import fs from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import * as tar from "tar/raw";
import { expect, it } from "vitest";
import { assertDoctorAgentLeaseAdmission } from "../commands/doctor-agent-lease-refusal.js";
import { buildBackupArchivePath } from "../infra/backup-archive-path-policy.js";
import { createBackupArchive } from "../infra/backup-create.js";
import { createVerifiedSqliteSnapshot } from "../infra/sqlite-snapshot.js";
import { createMaxSnapshotCopy } from "../snapshot/max-snapshot-copy.js";
import { withMaxTestState } from "../test-utils/max-test-state.js";
import { openMaxAgentDatabase } from "./max-agent-db.js";
import { openMaxStateDatabase } from "./max-state-db.js";
import { sanitizeMaxStateLeaseRows } from "./max-state-snapshot-sanitizer.js";

it.each(["private canary", "SQLite snapshot", "archive"] as const)(
  "%s permits copied-state maintenance while retaining the live source lease",
  async (kind) => {
    await withMaxTestState({ scenario: "minimal" }, async (state) => {
      const agent = openMaxAgentDatabase({ agentId: "main", env: state.env });
      const source = openMaxStateDatabase({ env: state.env });
      const sourceLeases = source.db.prepare("SELECT * FROM agent_database_leases").all();
      expect(sourceLeases).toEqual([
        expect.objectContaining({ agent_id: "main", path: agent.path, owner_pid: process.pid }),
      ]);
      await expect(assertDoctorAgentLeaseAdmission(state.env)).rejects.toThrow(
        "An agent database is in use",
      );
      const copiedStateDir = state.path("copy");
      let copyPath = path.join(copiedStateDir, "state", "max.sqlite");
      await fs.mkdir(path.dirname(copyPath), { recursive: true });
      if (kind === "private canary") {
        await createVerifiedSqliteSnapshot({ sourcePath: source.path, targetPath: copyPath });
        const copy = new DatabaseSync(copyPath);
        try {
          copy.exec("BEGIN IMMEDIATE");
          sanitizeMaxStateLeaseRows(copy);
          copy.exec("COMMIT");
        } finally {
          copy.close();
        }
      } else if (kind === "SQLite snapshot") {
        await createMaxSnapshotCopy({
          database: { path: source.path, identity: { role: "global" } },
          targetPath: copyPath,
        });
      } else {
        const archive = await createBackupArchive({
          output: state.path("backup.tar.gz"),
          includeWorkspace: false,
        });
        await tar.x({ file: archive.archivePath, cwd: copiedStateDir });
        copyPath = path.join(
          copiedStateDir,
          buildBackupArchivePath(archive.archiveRoot, source.path),
        );
      }
      const copyEnv = {
        ...state.env,
        MAX_STATE_DIR: path.dirname(path.dirname(copyPath)),
      };
      await expect(assertDoctorAgentLeaseAdmission(copyEnv)).resolves.toBeUndefined();
      expect(source.db.prepare("SELECT * FROM agent_database_leases").all()).toEqual(sourceLeases);
      expect(agent.db.isOpen).toBe(true);
      await expect(assertDoctorAgentLeaseAdmission(state.env)).rejects.toThrow(
        "An agent database is in use",
      );
    });
  },
);
