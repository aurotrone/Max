import type { MaxConfig } from "../config/types.max.js";

export const TEMPLATES_DISABLED_MESSAGE =
  "Templates is disabled in Gateway configuration. Set gateway.controlUi.experimental.templates to true or remove the override to discover or add Templates.";

export class TemplatesDisabledError extends Error {
  constructor() {
    super(TEMPLATES_DISABLED_MESSAGE);
    this.name = "TemplatesDisabledError";
  }
}

export function isTemplatesEnabled(config: MaxConfig): boolean {
  return config.gateway?.controlUi?.experimental?.templates !== false;
}

export function assertTemplatesEnabled(config: MaxConfig): void {
  if (!isTemplatesEnabled(config)) {
    throw new TemplatesDisabledError();
  }
}
