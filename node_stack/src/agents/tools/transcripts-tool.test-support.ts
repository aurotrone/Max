import path from "node:path";
import { afterEach, vi } from "vitest";
import { createTempDirTracker } from "../../../test/helpers/temp-dir.js";
import { createEmptyPluginRegistry } from "../../plugins/registry-empty.js";
import { setActivePluginRegistry } from "../../plugins/runtime.js";
import {
  closeMaxStateDatabaseAsync,
  closeMaxStateDatabaseForTest,
} from "../../state/max-state-db.js";
import { clearTranscriptCapturesForTest } from "../../transcripts/capture.test-support.js";
import type { TranscriptSourceProvider } from "../../transcripts/provider-types.js";
import { TranscriptsStore } from "../../transcripts/store.js";

export function useTranscriptTestState() {
  const dirs = createTempDirTracker();
  afterEach(async () => {
    await clearTranscriptCapturesForTest();
    setActivePluginRegistry(createEmptyPluginRegistry());
    vi.restoreAllMocks();
    vi.useRealTimers();
    await closeMaxStateDatabaseAsync();
    closeMaxStateDatabaseForTest();
    vi.unstubAllEnvs();
    dirs.cleanup();
  });
  return () => {
    const stateDir = dirs.make("max-transcripts-");
    vi.stubEnv("MAX_STATE_DIR", stateDir);
    return {
      stateDir,
      store: new TranscriptsStore(path.join(stateDir, "transcripts"), {
        env: { ...process.env, MAX_STATE_DIR: stateDir },
      }),
    };
  };
}

export function registerTranscriptTestProvider(
  provider: TranscriptSourceProvider,
  pluginId = provider.id,
) {
  const registry = createEmptyPluginRegistry();
  registry.transcriptSourceProviders.push({ pluginId, provider, source: import.meta.url });
  setActivePluginRegistry(registry);
}
