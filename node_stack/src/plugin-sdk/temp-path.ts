export {
  buildRandomTempFilePath,
  createTempDownloadTarget,
  resolvePreferredMaxTmpDir,
  sanitizeTempFileName,
  withTempDownloadPath,
} from "../infra/temp-download.js";
export {
  tempWorkspaceSync,
  type TempWorkspaceOptions,
  type TempWorkspaceSync,
  withTempWorkspaceSync,
} from "@max/fs-safe/temp";

export {
  tempWorkspace,
  withTempWorkspace,
  type CompatibleTempWorkspace as TempWorkspace,
} from "../infra/fs-safe-compat.js";
