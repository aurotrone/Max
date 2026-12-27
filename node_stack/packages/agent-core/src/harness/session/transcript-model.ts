export const MAX_TRANSCRIPT_ARTIFACT_PROVIDER = "max" as const;

export function isTranscriptArtifactProvider(provider: unknown): boolean {
  return provider === MAX_TRANSCRIPT_ARTIFACT_PROVIDER;
}
