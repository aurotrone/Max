import path from "node:path";
import { resolvePathViaExistingAncestorSync as resolvePathViaExistingAncestorSyncRaw } from "@max/fs-safe/advanced";
import { safeRealpathSync } from "@max/fs-safe/path";
import { runInDetachedAsyncContext } from "../shared/detached-async-context.js";
export { safeRealpathSync } from "@max/fs-safe/path";

export function resolvePathViaExistingAncestorSync(targetPath: string): string {
  return runInDetachedAsyncContext(() => resolvePathViaExistingAncestorSyncRaw(targetPath));
}

export function resolveRealpathOrAbsolute(value: string): string {
  return safeRealpathSync(value) ?? path.resolve(value);
}

export { resolveRootPath, resolveRootPathSync } from "@max/fs-safe/advanced";
