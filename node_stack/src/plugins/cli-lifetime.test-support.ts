import fs from "node:fs";
import path from "node:path";
import type { MaxConfig } from "../config/types.max.js";
import { registerPluginCliCommandsFromValidatedConfig } from "./cli.js";
import { makePluginLoaderTempDir } from "./loader.test-fixtures.js";

export const writeJson = (file: string, value: unknown) =>
  fs.writeFileSync(file, JSON.stringify(value));

export const cliEnv = (root: string) => ({
  MAX_CONFIG_PATH: path.join(root, "max.json"),
  MAX_STATE_DIR: path.join(root, "state"),
  MAX_DISABLE_BUNDLED_PLUGINS: "1",
});

export function createCliFixture(homeKey: "HOME" | "MAX_HOME" = "HOME") {
  const root = fs.realpathSync(makePluginLoaderTempDir());
  const env = { ...cliEnv(root), [homeKey]: root };
  return { root, configPath: env.MAX_CONFIG_PATH, env };
}

export const stringConfigSchema = (field: string, extra: Record<string, unknown> = {}) => ({
  type: "object",
  properties: { [field]: { type: "string" } },
  ...extra,
});

export function pluginConfig(
  plugin: { id: string; dir: string },
  entry: { enabled?: boolean; config?: Record<string, unknown> },
): MaxConfig {
  return {
    plugins: { load: { paths: [plugin.dir] }, allow: [plugin.id], entries: { [plugin.id]: entry } },
  };
}

export function patchManifest(dir: string, fields: Record<string, unknown>) {
  const file = path.join(dir, "max.plugin.json");
  writeJson(file, { ...JSON.parse(fs.readFileSync(file, "utf8")), ...fields });
}

export function registerCli(
  program: Parameters<typeof registerPluginCliCommandsFromValidatedConfig>[0],
  {
    env,
    ...options
  }: NonNullable<Parameters<typeof registerPluginCliCommandsFromValidatedConfig>[3]> & {
    env?: NodeJS.ProcessEnv;
  } = {},
) {
  return registerPluginCliCommandsFromValidatedConfig(program, env, undefined, options);
}
