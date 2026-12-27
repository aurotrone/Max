import type { Root as FsSafeRoot } from "@max/fs-safe/root";

export { acquireFileLockSync, createFileLockManager } from "@max/fs-safe/file-lock";

export function asFsSafeFileLockRoot(root: Omit<FsSafeRoot, "walk">): FsSafeRoot {
  return root as FsSafeRoot;
}
