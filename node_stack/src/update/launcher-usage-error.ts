export function reportLauncherUsageError(exitCode: number): void {
  if (exitCode !== 0 && process.env.MAX_LAUNCHER_IPC === "1" && process.connected) {
    process.send?.({ type: "max.usage-error", exitCode }, () => {});
  }
}
