import { refreshPreparedModelRuntimeSnapshots } from "../agents/prepared-model-runtime.js";
import type { MaxConfig } from "../config/types.max.js";

export class EmbeddedPreparedModelRuntimeHost {
  private ready: Promise<void> = Promise.resolve();

  publish(config: MaxConfig): void {
    this.ready = refreshPreparedModelRuntimeSnapshots(config);
    void this.ready.catch(() => undefined);
  }

  async waitUntilReady(): Promise<void> {
    for (;;) {
      const ready = this.ready;
      await ready;
      if (ready === this.ready) {
        return;
      }
    }
  }
}
