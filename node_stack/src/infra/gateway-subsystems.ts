import { isTruthyEnvValue } from "./env.js";

export const gatewaySubsystems = Object.freeze({
  portals: !isTruthyEnvValue(process.env.MAX_DISABLE_PORTALS),
});
