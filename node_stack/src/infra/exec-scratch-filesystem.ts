import path from "node:path";
import { FsSafeError } from "@max/fs-safe/errors";
import { root as openRoot } from "@max/fs-safe/root";
import { hasErrnoCode } from "./errno.js";
import { resolvePreferredMaxTmpDir } from "./tmp-max-dir.js";

export async function prepareExecScratchDirectory(
  workspaceDir: string,
  fallback: { preferredDir: string; stateDir: string },
): Promise<string> {
  const root = await openRoot(workspaceDir, { symlinks: "reject" });
  try {
    await root.mkdir(".max/tmp");
  } catch (error) {
    if (error instanceof FsSafeError && error.code !== "path-alias") {
      throw error;
    }
    const cause = error instanceof FsSafeError ? error.cause : error;
    if (!hasErrnoCode(cause, "EACCES") && !hasErrnoCode(cause, "EROFS")) {
      throw error;
    }
    return resolvePreferredMaxTmpDir(fallback);
  }
  return path.join(root.rootReal, ".max", "tmp");
}
