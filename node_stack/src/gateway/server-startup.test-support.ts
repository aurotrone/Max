import { createMaxTestState } from "../test-utils/max-test-state.js";
import type { GatewayServerOptions } from "./server-public.js";

export async function createStartupTestState(
  label: string,
  env: Record<string, string | undefined> = {
    MAX_GATEWAY_PASSWORD: undefined,
    MAX_GATEWAY_TOKEN: undefined,
  },
) {
  const state = await createMaxTestState({
    label,
    layout: "home",
    env: {
      MAX_SKIP_BROWSER_CONTROL_SERVER: "1",
      MAX_SKIP_CANVAS_HOST: "1",
      MAX_SKIP_CHANNELS: "1",
      MAX_SKIP_CRON: "1",
      MAX_SKIP_GMAIL_WATCHER: "1",
      MAX_SKIP_PROVIDERS: "1",
      MAX_TEST_MINIMAL_GATEWAY: "1",
      VITEST: "1",
      ...env,
    },
  });
  return Object.assign(state, { [Symbol.asyncDispose]: state.cleanup });
}

export function gatewayStartupOptions(token: string): GatewayServerOptions {
  return {
    auth: { mode: "token", token },
    bind: "loopback",
    controlUiEnabled: false,
    sidecarStartup: "defer",
  };
}
