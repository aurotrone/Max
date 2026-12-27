import { readPositiveIntEnv } from "../env-limits.mjs";

export function readGatewayNetworkClientConnectTimeoutMs(env: NodeJS.ProcessEnv = process.env) {
  if (env.MAX_GATEWAY_NETWORK_CLIENT_CONNECT_TIMEOUT_MS != null) {
    return readPositiveIntEnv("MAX_GATEWAY_NETWORK_CLIENT_CONNECT_TIMEOUT_MS", 80000, env);
  }
  return readPositiveIntEnv("MAX_GATEWAY_NETWORK_CONNECT_READY_TIMEOUT_MS", 80000, env);
}
