import path from "node:path";

export const GATEWAY_STARTUP_MUTATED_ENV_KEYS = [
  "PATH",
  "MAX_GATEWAY_PORT",
  "MAX_PATH_BOOTSTRAPPED",
] as const;

export const GATEWAY_TEST_ENV_KEYS = [
  "HOME",
  "USERPROFILE",
  ...GATEWAY_STARTUP_MUTATED_ENV_KEYS,
  "MAX_STATE_DIR",
  "MAX_CONFIG_PATH",
  "MAX_AGENT_DIR",
  "MAX_GATEWAY_TOKEN",
  "MAX_SKIP_BROWSER_CONTROL_SERVER",
  "MAX_SKIP_GMAIL_WATCHER",
  "MAX_SKIP_CANVAS_HOST",
  "MAX_BUNDLED_PLUGINS_DIR",
  "MAX_DISABLE_BUNDLED_PLUGINS",
  "MAX_SKIP_CHANNELS",
  "MAX_SKIP_PROVIDERS",
  "MAX_SKIP_CRON",
  "MAX_TEST_MINIMAL_GATEWAY",
] as const;

export const KERNEL_TEST_ENV = {
  MAX_GATEWAY_PASSWORD: undefined,
  MAX_GATEWAY_TOKEN: undefined,
  MAX_SKIP_BROWSER_CONTROL_SERVER: "1",
  MAX_SKIP_CANVAS_HOST: "1",
  MAX_SKIP_CHANNELS: "1",
  MAX_SKIP_CRON: "1",
  MAX_SKIP_GMAIL_WATCHER: "1",
  MAX_SKIP_PROVIDERS: "1",
  MAX_TEST_MINIMAL_GATEWAY: "1",
  VITEST: "1",
};

export function kernelGatewayTestStateOptions(label: string) {
  return {
    label,
    env: {
      ...KERNEL_TEST_ENV,
      VITEST: process.env.VITEST,
      MAX_TEST_MINIMAL_GATEWAY: undefined,
      MAX_DISABLE_BUNDLED_PLUGINS: "1",
    },
  };
}

export function createGatewayBackgroundTestEnv(token: string) {
  return {
    MAX_GATEWAY_TOKEN: token,
    MAX_SKIP_CHANNELS: "1",
    MAX_SKIP_GMAIL_WATCHER: "1",
    MAX_SKIP_CRON: "1",
    MAX_SKIP_CANVAS_HOST: "1",
    MAX_SKIP_BROWSER_CONTROL_SERVER: "1",
    MAX_SKIP_PROVIDERS: "1",
    MAX_DISABLE_BUNDLED_PLUGINS: "1",
  };
}

export function createPluginEnabledGatewayTestEnv() {
  return {
    MAX_TEST_MINIMAL_GATEWAY: undefined,
    MAX_SKIP_CHANNELS: "1",
    MAX_SKIP_GMAIL_WATCHER: "1",
    MAX_SKIP_CRON: "1",
    MAX_SKIP_CANVAS_HOST: "1",
    MAX_SKIP_BROWSER_CONTROL_SERVER: "1",
    MAX_DISABLE_BUNDLED_PLUGINS: undefined,
  };
}

export function createAuthorityGatewayTestEnv() {
  return {
    MAX_TEST_MINIMAL_GATEWAY: undefined,
    MAX_SKIP_CHANNELS: "1",
    MAX_SKIP_CRON: "1",
    MAX_DISABLE_BONJOUR: "1",
    MAX_SKIP_GMAIL_WATCHER: "1",
    MAX_SKIP_CANVAS_HOST: "1",
    MAX_SKIP_BROWSER_CONTROL_SERVER: "1",
    MAX_DISABLE_BUNDLED_PLUGINS: "1",
  };
}

export function snapshotGatewayStartupEnv(): Record<string, string | undefined> {
  return Object.fromEntries(GATEWAY_STARTUP_MUTATED_ENV_KEYS.map((key) => [key, process.env[key]]));
}

export function createGatewayArtifactTestEnv(root: string, state: string, configPath: string) {
  return {
    MAX_HOME: root,
    MAX_STATE_DIR: state,
    MAX_CONFIG_PATH: configPath,
    MAX_SKIP_CHANNELS: "1",
    MAX_SKIP_GMAIL_WATCHER: "1",
    MAX_SKIP_CRON: "1",
    MAX_SKIP_CANVAS_HOST: "1",
    MAX_SKIP_BROWSER_CONTROL_SERVER: "1",
    MAX_SKIP_PROVIDERS: "1",
    MAX_DISABLE_BUNDLED_PLUGINS: "0",
    MAX_BUNDLED_PLUGINS_DIR: path.resolve("dist/extensions"),
  };
}

export const PROVIDER_AUTH_INTEGRATION_ENV = {
  MAX_DISABLE_BUNDLED_PLUGINS: "1",
  MAX_BUNDLED_PLUGINS_DIR: undefined,
  MAX_OAUTH_DIR: undefined,
  MAX_GATEWAY_URL: undefined,
  MAX_GATEWAY_PORT: undefined,
  MAX_GATEWAY_TOKEN: undefined,
  MAX_GATEWAY_PASSWORD: undefined,
};

export const MODELS_AUTH_INTEGRATION_ENV = {
  MAX_TEST_MINIMAL_GATEWAY: "0",
  MAX_SKIP_CHANNELS: "1",
  MAX_SKIP_GMAIL_WATCHER: "1",
  MAX_SKIP_CRON: "1",
  MAX_SKIP_CANVAS_HOST: "1",
  MAX_SKIP_BROWSER_CONTROL_SERVER: "1",
  MAX_DISABLE_BUNDLED_PLUGINS: "1",
};

export const WITHOUT_OPENAI_ENV_AUTH = {
  CODEX_API_KEY: undefined,
  CODEX_HOME: "/__max_models_list_test__/codex",
  OPENAI_API_KEY: undefined,
  OPENAI_BASE_URL: undefined,
  OPENAI_OAUTH_TOKEN: undefined,
  CHATGPT_OAUTH_TOKEN: undefined,
} as const;
