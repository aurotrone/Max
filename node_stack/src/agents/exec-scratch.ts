import { getFsSafeNativeConfig } from "@max/fs-safe/config";
import { resolveStateDir } from "../config/state-dir.js";
import {
  assertFsSafeFilesystemSuccess,
  runFsSafeFilesystemTask,
} from "../infra/fs-safe-filesystem-worker.js";
import { DEFAULT_POSIX_TMP_ROOT } from "../infra/tmp-max-dir.js";

export async function prepareAgentExecScratch(workspaceDir: string) {
  const reply = await runFsSafeFilesystemTask({
    type: "exec-scratch",
    workspaceDir,
    stateDir: resolveStateDir(),
    preferredDir: process.env.MAX_INTERNAL_WORKER_TMPDIR ?? DEFAULT_POSIX_TMP_ROOT,
    nativeMode: getFsSafeNativeConfig().mode,
  });
  assertFsSafeFilesystemSuccess(reply);
  const { directory } = reply;
  return { TMPDIR: directory, TMP: directory, TEMP: directory };
}
