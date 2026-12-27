import type { MaxConfig } from "../config/types.max.js";

export type MaxPluginNodeHostCommandAvailabilityContext = {
  config: MaxConfig;
  env: NodeJS.ProcessEnv;
};

export type MaxPluginNodeHostCommandIo = {
  emitChunk(chunk: string): Promise<void>;
  onInput(callback: (payloadJSON: string) => void): void;
  frames?: {
    send(message: Uint8Array): Promise<void>;
    onMessage(listener: (message: Uint8Array) => void | Promise<void>): () => void;
  };
  signal: AbortSignal;
};

export type MaxPluginNodeWorkspace = {
  workspaceDir: string;
  environmentId: string;
  sessionId: string;
  ownerEpoch: number;
  sessionKey: string;
};

export type MaxPluginNodeWorkspaceLease = {
  workspaceDir: string;
  homeDir?: string;
  release: () => void;
  processEnvironment?: {
    prepare: (sanitizedEnv: NodeJS.ProcessEnv) => NodeJS.ProcessEnv;
    assertCurrent: () => void;
    redactOutput: (text: string) => string;
  };
};

export type MaxPluginNodeHostCommandContext = {
  sendNodeEvent(event: string, payload: unknown): Promise<unknown>;
  sessionKey?: string;
  signal?: AbortSignal;
  prepareExecAuthorization?: (source: "human-approved" | "session-full") => () => void;
  /** @deprecated Use acquireManagedWorkspaceAsync; final compatibility day: 2026-12-31. Removal in the first January 2027 stable release. */
  acquireManagedWorkspace?: (request: MaxPluginNodeWorkspace) => {
    workspaceDir: string;
    homeDir?: string;
    release: () => void;
  };
  acquireManagedWorkspaceAsync?: (
    request: MaxPluginNodeWorkspace,
  ) => Promise<MaxPluginNodeWorkspaceLease>;
};

type MaxPluginNodeHostCommandBase = {
  command: string;
  cap?: string;
  dangerous?: boolean;
  prepare?: (context: MaxPluginNodeHostCommandAvailabilityContext) => Promise<void> | void;
  isAvailable?: (context: MaxPluginNodeHostCommandAvailabilityContext) => boolean;
  watchAvailability?: (
    context: MaxPluginNodeHostCommandAvailabilityContext,
    onChange: () => void,
  ) => (() => void | Promise<void>) | void;
  onDisconnect?: () => Promise<void> | void;
  hasActiveWork?: () => boolean;
  computerUse?: (context: MaxPluginNodeHostCommandAvailabilityContext) => unknown;
  agentTool?: {
    name: string;
    description: string;
    parameters?: Record<string, unknown>;
    defaultPlatforms?: Array<"ios" | "android" | "macos" | "windows" | "linux" | "unknown">;
    mcp?: { server: string; tool: string };
  };
};

export type MaxPluginNodeHostCommand = MaxPluginNodeHostCommandBase & {
  duplex?: boolean | "optional";
  handle: (
    paramsJSON?: string | null,
    io?: MaxPluginNodeHostCommandIo,
    context?: MaxPluginNodeHostCommandContext,
  ) => Promise<string>;
};
