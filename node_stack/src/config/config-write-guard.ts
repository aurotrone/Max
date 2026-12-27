import { resolveIsConfigReadOnly, resolveIsNixMode } from "./paths.js";

const NIX_MAX_AGENT_FIRST_URL = "https://github.com/max/nix-max#quick-start";
const NIX_OVERVIEW_URL = "https://docs.max.ai/install/nix";

export class ConfigReadOnlyError extends Error {
  readonly code = "MAX_CONFIG_READONLY";

  constructor(params: { configPath?: string } = {}) {
    super(
      [
        "Config is externally managed (`MAX_CONFIG_READONLY=1`), so Max treats max.json as immutable.",
        ...(params.configPath ? [`Config path: ${params.configPath}`] : []),
        "Edit the config in your external deployment source, then redeploy or restart Max as needed.",
      ].join("\n"),
    );
    this.name = "ConfigReadOnlyError";
  }
}

export class NixModeConfigMutationError extends Error {
  readonly code = "MAX_NIX_MODE_CONFIG_IMMUTABLE";

  constructor(params: { configPath?: string } = {}) {
    super(
      [
        "Config is managed by Nix (`MAX_NIX_MODE=1`), so Max treats max.json as immutable.",
        "This usually means nix-max, the first-party Nix distribution, or another Nix-managed package set this mode.",
        ...(params.configPath ? [`Config path: ${params.configPath}`] : []),
        "Do not run setup, onboarding, max update, plugin install/update/uninstall/enable, doctor repair/token-generation, or config set against this file.",
        "Edit the Nix source for this install instead. For nix-max, edit `programs.max.config` or `instances.<name>.config`, then rebuild with Home Manager or NixOS.",
        `Agent-first Nix setup: ${NIX_MAX_AGENT_FIRST_URL}`,
        `Max Nix overview: ${NIX_OVERVIEW_URL}`,
      ].join("\n"),
    );
    this.name = "NixModeConfigMutationError";
  }
}

export function assertConfigWriteAllowedInCurrentMode(
  params: {
    configPath?: string;
    env?: NodeJS.ProcessEnv;
  } = {},
): void {
  if (!resolveIsConfigReadOnly(params.env)) {
    return;
  }
  throw createConfigMutationError(params);
}

export function createConfigMutationError(
  params: { configPath?: string; env?: NodeJS.ProcessEnv } = {},
): Error {
  return resolveIsNixMode(params.env)
    ? new NixModeConfigMutationError(params)
    : new ConfigReadOnlyError(params);
}
