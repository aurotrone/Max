import type { MaxConfig } from "max/plugin-sdk/config-contracts";
import { preserveLlamaCppEmbeddingModel } from "./src/embedding-config.js";

export function normalizeCompatibilityConfig({ cfg }: { cfg: MaxConfig }): {
  config: MaxConfig;
  changes: string[];
} {
  const config = preserveLlamaCppEmbeddingModel(cfg);
  return {
    config,
    changes:
      config === cfg
        ? []
        : [
            "Preserved existing local embedding spaces by explicitly selecting EmbeddingGemma 300M for implicit models. To opt in, select EmbeddingGemma 2 with a compatible runtime and rebuild affected indexes.",
          ],
  };
}
