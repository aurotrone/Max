import fs from "node:fs";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import {
  isMaxStateDatabaseOpen,
  openMaxStateDatabase,
} from "../../state/max-state-db.js";
import { installDeliveryQueueTmpDirHooks } from "./delivery-queue.test-helpers.js";

describe("installDeliveryQueueTmpDirHooks", () => {
  let caseDir = "";

  afterEach(() => {
    expect(isMaxStateDatabaseOpen()).toBe(false);
  });

  afterAll(() => {
    expect(fs.existsSync(caseDir)).toBe(false);
  });

  describe("per-case cleanup", () => {
    const { tmpDir } = installDeliveryQueueTmpDirHooks();

    it("closes state per case and removes the directory after the suite", () => {
      caseDir = tmpDir();
      openMaxStateDatabase({ env: { ...process.env, MAX_STATE_DIR: caseDir } });
      expect(isMaxStateDatabaseOpen()).toBe(true);
      expect(fs.existsSync(caseDir)).toBe(true);
    });
  });
});
