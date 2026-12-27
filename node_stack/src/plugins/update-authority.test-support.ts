import fs from "node:fs/promises";
import path from "node:path";
import { expect, vi } from "vitest";
import type { MaxConfig } from "../config/types.max.js";
import * as temporaryState from "../infra/tmp-max-dir.js";
import type { UpdateRecoveryFence } from "../infra/update-run-recovery.js";
import type { MaxTestState } from "../test-utils/max-test-state.js";
import type { PluginCapabilityConsentHandler } from "./capability-consent.js";

type Plugins = NonNullable<MaxConfig["plugins"]>;

export async function withPluginState<T>(
  label: string,
  run: (state: MaxTestState) => Promise<T>,
) {
  const { withMaxTestState } = await import("../test-utils/max-test-state.js");
  return withMaxTestState({ label, env: { MAX_DISABLE_BUNDLED_PLUGINS: "1" } }, run);
}

export function pluginInstallRoots(state: MaxTestState) {
  return {
    stateDir: state.stateDir,
    extensionsDir: state.statePath("extensions"),
    npmDir: state.statePath("npm"),
    gitDir: state.statePath("git"),
  };
}

export async function useUpdateControl(state: MaxTestState) {
  const control = state.path("control");
  await fs.mkdir(control, { mode: 0o700 });
  vi.spyOn(temporaryState, "resolvePreferredMaxTmpDir").mockReturnValue(control);
}

export async function withUpdater<T>(
  state: MaxTestState,
  run: (fence: UpdateRecoveryFence) => Promise<T>,
) {
  const { createUpdateRun } = await import("../infra/update-run-ledger.js");
  const { withUpdateCommandExecutor } =
    await import("../cli/update-cli/update-command-executor.js");
  const update = createUpdateRun({ trigger: "cli" }, { env: state.env });
  return withUpdateCommandExecutor(update.runId, async (executor) =>
    run(await executor.enter(state.root, { preflight: true })),
  );
}

export function singleInstallConfig(
  id: string,
  record: NonNullable<Plugins["installs"]>[string],
  plugins: Omit<Plugins, "installs"> = {},
): MaxConfig {
  return { plugins: { ...plugins, installs: { [id]: record } } };
}

export const acceptCapabilities: PluginCapabilityConsentHandler = async ({ reviewToken }) => ({
  reviewToken,
});

export async function snapshotNpmProject(root: string, packageDir: string) {
  const identities = await Promise.all(
    [root, packageDir].map(async (dir) => {
      const stat = await fs.lstat(dir, { bigint: true });
      expect(stat.isDirectory()).toBe(true);
      return [stat.dev, stat.ino];
    }),
  );
  const files = await Promise.all(
    [
      path.join(root, "package.json"),
      path.join(root, "package-lock.json"),
      path.join(packageDir, "package.json"),
      path.join(packageDir, "max.plugin.json"),
      path.join(packageDir, "dist", "index.js"),
    ].map((file) => fs.readFile(file)),
  );
  return { identities, files };
}
