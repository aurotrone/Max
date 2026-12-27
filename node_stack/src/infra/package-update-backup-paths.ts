export function isLegacyPackageBackupName(name: string): boolean {
  return /^\.max[.-]package-backup-\d+-\d+$/u.test(name);
}

export function isPackageUpdateRecoveryArtifactName(name: string): boolean {
  return /^\.max[.-]package-(?:backup-|activation-)/u.test(name);
}
