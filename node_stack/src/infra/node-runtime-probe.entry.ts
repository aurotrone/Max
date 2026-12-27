import process from "node:process";
import { isSupportedMaxNodeVersion } from "../../node-version.mjs";

const requiredFlag = process.argv[2];
process.stdout.write(
  !process.versions.bun &&
    isSupportedMaxNodeVersion(process.versions.node) &&
    (!requiredFlag || process.allowedNodeEnvironmentFlags.has(requiredFlag))
    ? process.execPath
    : "",
);
