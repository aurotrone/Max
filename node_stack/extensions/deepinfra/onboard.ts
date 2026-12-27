import {
  createAliasOnlyPresetAppliers,
  type MaxConfig,
} from "max/plugin-sdk/provider-onboard";
import { DEEPINFRA_DEFAULT_MODEL_REF } from "./provider-static-catalog.js";

export function applyDeepInfraConfig(
  cfg: MaxConfig,
  modelRef: string = DEEPINFRA_DEFAULT_MODEL_REF,
): MaxConfig {
  return createAliasOnlyPresetAppliers({ modelRef, alias: "DeepInfra" }).applyConfig(cfg);
}
