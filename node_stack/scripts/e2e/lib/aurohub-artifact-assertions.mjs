import fs from "node:fs";
import path from "node:path";
import { assertRealPathInside } from "./max-state-paths.mjs";

export function assertAuroHubExternalInstallContract(installPath, label) {
  const maxPeerPath = path.join(installPath, "node_modules", "max");
  if (!fs.existsSync(maxPeerPath)) {
    throw new Error(`missing ${label} max peer symlink: ${maxPeerPath}`);
  }
  if (!fs.lstatSync(maxPeerPath).isSymbolicLink()) {
    throw new Error(`${label} max peer is not a symlink: ${maxPeerPath}`);
  }
  const hostRoot = fs.realpathSync(process.env.MAX_E2E_HOST_ROOT || process.cwd());
  const linkedHostRoot = fs.realpathSync(maxPeerPath);
  if (linkedHostRoot !== hostRoot) {
    throw new Error(`expected ${label} max peer ${linkedHostRoot} to target ${hostRoot}`);
  }

  const dependencyPackagePath = path.join(installPath, "node_modules", "is-number", "package.json");
  if (fs.existsSync(dependencyPackagePath)) {
    assertRealPathInside(installPath, dependencyPackagePath, `${label} isolated dependency`);
  }
}

export function assertAuroHubArtifactMetadata(record, messagePrefixes) {
  if (record.artifactKind === "legacy-zip") {
    if (record.artifactFormat !== "zip") {
      throw new Error(`${messagePrefixes.legacyZip}: ${JSON.stringify(record)}`);
    }
    return;
  }

  if (record.artifactKind !== "npm-pack" || record.artifactFormat !== "tgz") {
    throw new Error(`${messagePrefixes.artifact}: ${JSON.stringify(record)}`);
  }
  if (!record.auropackSha256 || typeof record.auropackSize !== "number") {
    throw new Error(`${messagePrefixes.auropack}: ${JSON.stringify(record)}`);
  }
  if (!record.npmIntegrity || !record.npmShasum || !record.npmTarballName) {
    throw new Error(`${messagePrefixes.npm}: ${JSON.stringify(record)}`);
  }
}
