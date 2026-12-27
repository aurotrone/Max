export function worktreeSnapshotBase(ref: string, commit: string): string {
  return ref.startsWith("refs/max/snapshots/clean-v1/") ? commit : `${commit}^`;
}
