import { freezeJsonSnapshot } from "../shared/immutable-data.js";
import { cloneConfigWithResolutionFacts } from "./resolution-facts.js";
import { runtimeConfigPublication } from "./runtime-config-publication.js";
import type { MaxConfig } from "./types.max.js";

type RuntimeConfigCapture = Readonly<{
  source: MaxConfig;
  origin: MaxConfig;
  runtimeOwned: boolean;
}>;

const captures = new WeakMap<MaxConfig, RuntimeConfigCapture>();

export function getRuntimeConfigCapture(
  config: MaxConfig | undefined,
): RuntimeConfigCapture | undefined {
  return config ? captures.get(config) : undefined;
}

const publishedSources = new WeakMap<MaxConfig, MaxConfig>();

export function recordPublishedRuntimeConfigSource(
  config: MaxConfig,
  source: MaxConfig,
): void {
  publishedSources.set(config, source);
}

export function getPublishedRuntimeConfigSource(
  config: MaxConfig | undefined,
): MaxConfig | undefined {
  return config ? publishedSources.get(config) : undefined;
}

export function captureRuntimeConfigWithSource(
  config: MaxConfig,
  source: MaxConfig,
  runtimeOwner = runtimeConfigPublication.current?.config,
): MaxConfig {
  const clone = (value: MaxConfig) =>
    freezeJsonSnapshot(cloneConfigWithResolutionFacts(value));
  const captured = clone(config);
  const capturedSource = source === config ? captured : clone(source);
  captures.set(captured, {
    source: capturedSource,
    origin: config,
    runtimeOwned: config === runtimeOwner,
  });
  if (capturedSource !== captured) {
    captures.set(capturedSource, {
      source: capturedSource,
      origin: source,
      runtimeOwned: source === runtimeOwner,
    });
  }
  return captured;
}

export type CapturedRuntimeConfigRead = { config: MaxConfig; env: NodeJS.ProcessEnv };
