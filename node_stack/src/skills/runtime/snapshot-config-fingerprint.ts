import { stableStringify } from "@max/normalization-core";
import { redactConfigObject } from "../../config/redact-snapshot.js";
import type { MaxConfig } from "../../config/types.max.js";
import { sha256Hex } from "../../infra/crypto-digest.js";

let configFingerprints = new WeakMap<MaxConfig, string>();

export function fingerprintSkillSnapshotConfig(config: MaxConfig): string {
  const cached = configFingerprints.get(config);
  if (cached) {
    return cached;
  }
  const fingerprint = sha256Hex(stableStringify(redactConfigObject(config)));
  configFingerprints.set(config, fingerprint);
  return fingerprint;
}

export function resetSkillSnapshotConfigFingerprintCache(): void {
  configFingerprints = new WeakMap();
}
