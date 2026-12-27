export const CODEX_NATIVE_PROFILE_IMPORT_COMMAND =
  "max models auth login --provider openai --method oauth";

export class CodexAppServerAuthProfileUnavailableError extends Error {
  readonly code = "selected_auth_profile_unavailable";
}

export function formatCodexAuthProfileUnavailableMessage(profileId: string): string {
  const missing = `Codex app-server auth profile "${profileId}" was not found in the Max credential store. This is a local credential lookup failure.`;
  return profileId === "openai:default"
    ? `${missing} Since 2026.9.5, Max no longer supplies this profile from the native Codex login. Sign in to OpenAI in Max for this agent, then retry.`
    : `${missing} Restore or select an existing OpenAI profile, then retry.`;
}
