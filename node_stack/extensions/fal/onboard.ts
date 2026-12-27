import {
  applyAgentDefaultMediaModel,
  type MaxConfig,
} from "max/plugin-sdk/provider-onboard";

const FAL_DEFAULT_IMAGE_MODEL_REF = "fal/fal-ai/flux/dev";

export function applyFalConfig(cfg: MaxConfig): MaxConfig {
  return applyAgentDefaultMediaModel(cfg, "image", FAL_DEFAULT_IMAGE_MODEL_REF);
}
