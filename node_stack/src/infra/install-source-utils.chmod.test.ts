import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAutoCleanupTempDirTracker } from "../../test/helpers/temp-dir.js";

const resolvePreferredMaxTmpDirMock = vi.hoisted(() => vi.fn());

vi.mock("./tmp-max-dir.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./tmp-max-dir.js")>();
  return {
    ...actual,
    resolvePreferredMaxTmpDir: resolvePreferredMaxTmpDirMock,
  };
});

import { withInstallWorkspace } from "./install-source-utils.js";

describe("withInstallWorkspace private root", () => {
  const tempDirs = useAutoCleanupTempDirTracker(afterEach);

  it.runIf(process.platform !== "win32").each(["missing", "writable"] as const)(
    "preserves parent temp root permissions when securing a %s Max temp root",
    async (state) => {
      const mockParentRoot = tempDirs.make("max-chmod-test-");
      const mockMaxDir = path.join(mockParentRoot, "max");

      if (state === "writable") {
        await fs.mkdir(mockMaxDir);
        await fs.chmod(mockMaxDir, 0o777);
      }
      await fs.chmod(mockParentRoot, 0o1777);
      const canonicalMaxDir = path.join(await fs.realpath(mockParentRoot), "max");

      const { resolvePreferredMaxTmpDir } =
        await vi.importActual<typeof import("./tmp-max-dir.js")>("./tmp-max-dir.js");
      resolvePreferredMaxTmpDirMock.mockImplementation(() =>
        resolvePreferredMaxTmpDir({
          preferredDir: mockMaxDir,
          tmpdir: () => mockParentRoot,
          warn: vi.fn(),
        }),
      );

      let observedDir = "";
      const value = await withInstallWorkspace("max-test-", async (tmpDir) => {
        observedDir = tmpDir;
        expect(path.dirname(tmpDir)).toBe(canonicalMaxDir);
        expect((await fs.stat(mockMaxDir)).mode & 0o7777).toBe(0o700);
        expect((await fs.stat(tmpDir)).mode & 0o7777).toBe(0o700);
        await fs.writeFile(path.join(tmpDir, "marker.txt"), "ok");
        return "done";
      });

      expect(value).toBe("done");

      await expect(
        fs.stat(observedDir).then(
          () => true,
          () => false,
        ),
      ).resolves.toBe(false);

      const privateRootStat = await fs.stat(mockMaxDir);
      expect(privateRootStat.mode & 0o7777).toBe(0o700);

      const parentStat = await fs.stat(mockParentRoot);
      expect(parentStat.mode & 0o7777).toBe(0o1777);
    },
  );
});
