import fs from "node:fs/promises";
import path from "node:path";
import { writeFixtureJson } from "../../../cli/cli-fixtures.test-support.js";
import type { MaxConfig } from "../../../config/types.max.js";
import type { PluginInstallRecord } from "../../../config/types.plugins.js";
import { seedInstalledPluginIndex } from "../../../plugins/test-helpers/installed-plugin-index.js";
import type { MaxTestState } from "../../../test-utils/max-test-state.js";

export async function seedRecoveryOwner(
  state: MaxTestState,
  config: MaxConfig,
  options: { version?: string; minHostVersion?: string; root?: string } = {},
) {
  const root = options.root ?? state.statePath("extensions", "max-qqbot");
  const version = options.version ?? "2.0.3";
  await fs.mkdir(root, { recursive: true });
  await fs.writeFile(path.join(root, "index.js"), "module.exports = {};\n");
  await writeFixtureJson(path.join(root, "max.plugin.json"), {
    id: "max-qqbot",
    legacyPluginIds: ["qqbot"],
    configSchema: { type: "object" },
  });
  await writeFixtureJson(path.join(root, "package.json"), {
    name: "@tencent-connect/max-qqbot",
    version,
    max: {
      extensions: ["./index.js"],
      ...(options.minHostVersion ? { install: { minHostVersion: options.minHostVersion } } : {}),
    },
  });
  const records: Record<string, PluginInstallRecord> = {
    "max-qqbot": {
      source: "npm",
      spec: `@tencent-connect/max-qqbot@${version}`,
      resolvedName: "@tencent-connect/max-qqbot",
      resolvedSpec: `@tencent-connect/max-qqbot@${version}`,
      version,
      installPath: root,
    },
  };
  await seedInstalledPluginIndex(records, { config, env: state.env });
  return { root, records };
}
