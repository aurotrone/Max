export function agentHarnessBuildsMaxTools(harnessId: string): boolean {
  return harnessId === "codex" || harnessId === "copilot";
}

export function agentHarnessExposesMaxTools(harnessId: string): boolean {
  return harnessId === "max" || agentHarnessBuildsMaxTools(harnessId);
}
