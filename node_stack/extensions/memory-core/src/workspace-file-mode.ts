import type { MaxConfig } from "max/plugin-sdk/config-contracts";

type AgentDefaults = NonNullable<NonNullable<MaxConfig["agents"]>["defaults"]>;
export type WorkspaceFileMode = AgentDefaults["workspaceFileMode"];

export function resolveWorkspaceCreationMode(configured: WorkspaceFileMode): number {
  return configured === undefined
    ? 0o600
    : Number.parseInt(configured, 8) & ~process.umask() & 0o666;
}
