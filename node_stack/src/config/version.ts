import { parse as parseSemver, type SemVer } from "semver";
import {
  compareMaxSemver,
  isMaxCorrectionSemver,
  normalizeLegacyDotBetaVersion,
} from "../infra/semver.js";

function parseMaxVersion(raw: string | null | undefined): SemVer | null {
  if (!raw) {
    return null;
  }
  const normalized = normalizeLegacyDotBetaVersion(raw.trim());
  return parseSemver(normalized);
}

export function normalizeMaxVersionBase(raw: string | null | undefined): string | null {
  const parsed = parseMaxVersion(raw);
  if (!parsed) {
    return null;
  }
  return `${parsed.major}.${parsed.minor}.${parsed.patch}`;
}

export function compareMaxVersions(
  a: string | null | undefined,
  b: string | null | undefined,
): number | null {
  const parsedA = parseMaxVersion(a);
  const parsedB = parseMaxVersion(b);
  if (!parsedA || !parsedB) {
    return null;
  }
  return compareMaxSemver(parsedA, parsedB);
}

export function shouldWarnOnTouchedVersion(
  current: string | null | undefined,
  touched: string | null | undefined,
): boolean {
  const parsedCurrent = parseMaxVersion(current);
  const parsedTouched = parseMaxVersion(touched);
  if (parsedCurrent && parsedTouched && parsedCurrent.compareMain(parsedTouched) === 0) {
    if (parsedTouched.prerelease.length === 0 || isMaxCorrectionSemver(parsedTouched)) {
      return false;
    }
  }
  return parsedCurrent !== null && parsedTouched !== null
    ? compareMaxSemver(parsedCurrent, parsedTouched) < 0
    : false;
}
