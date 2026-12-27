import { resolveExtraBootstrapPatterns } from "../../../agents/workspace-bootstrap-policy.js";
import { loadExtraBootstrapFilesWithDiagnostics } from "../../../agents/workspace.js";
import type { MaxConfig } from "../../../config/types.max.js";
export async function loadDeclaredExtraBootstrapFiles(params: {
  config: MaxConfig | undefined;
  workspaceDir: string;
}): ReturnType<typeof loadExtraBootstrapFilesWithDiagnostics> {
  const patterns = resolveExtraBootstrapPatterns(params.config);
  if (patterns.length === 0) {
    return { files: [], diagnostics: [] };
  }
  return loadExtraBootstrapFilesWithDiagnostics(params.workspaceDir, patterns);
}
