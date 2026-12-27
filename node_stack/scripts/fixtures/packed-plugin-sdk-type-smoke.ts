import { defineToolPlugin } from "max/plugin-sdk/tool-plugin";
import {
  startWebSocketKeepalive,
  type WebSocketKeepaliveSocket,
} from "max/plugin-sdk/websocket-runtime";
import "./packed-plugin-sdk-setup-consumer.js";

declare const legacySocket: {
  readyState: number;
  bufferedAmount: number;
  ping(data?: undefined, mask?: undefined, callback?: (error?: Error) => void): void;
  on(event: "pong", listener: () => void): void;
  off(event: "pong" | "close", listener: () => void): void;
  once(event: "close", listener: () => void): void;
  terminate(): void;
};
startWebSocketKeepalive(legacySocket);
declare const inputs: { [K in "ping" | "on" | "off"]: Parameters<WebSocketKeepaliveSocket[K]> };
legacySocket.ping(...inputs.ping);
legacySocket.on(...inputs.on);
legacySocket.off(...inputs.off);

type PublicPluginSdkModules = [
  typeof import("max/plugin-sdk/core"),
  typeof import("max/plugin-sdk/channel-entry-contract"),
  typeof import("max/plugin-sdk/config-contracts"),
  typeof import("max/plugin-sdk/plugin-entry"),
  typeof import("max/plugin-sdk/runtime-env"),
  typeof import("max/plugin-sdk/tool-plugin"),
];

const resolvedModules = null as unknown as PublicPluginSdkModules;
void resolvedModules;
void defineToolPlugin;
