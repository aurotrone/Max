import { isArtifactPreservingStateRead } from "../state/artifact-preserving-state-reads.js";
import { captureMaxStateWorkerContext } from "../state/max-state-worker-context.js";
import { resolveInstalledPluginIndexStateDatabaseOptions } from "./installed-plugin-index-store-path.js";
import { getPluginSourceAdmissionPublisher } from "./plugin-source-admission-context.js";
import type { PluginSourceAdmissionPublication } from "./plugin-source-admission.types.js";

export function createPluginSourceAdmissionPublisher(
  options: { env?: NodeJS.ProcessEnv; stateDir?: string } = {},
): ((publication: PluginSourceAdmissionPublication) => Promise<boolean>) | undefined {
  if (isArtifactPreservingStateRead()) {
    return undefined;
  }
  const delegated = getPluginSourceAdmissionPublisher();
  if (delegated) {
    return delegated;
  }
  let context: ReturnType<typeof captureMaxStateWorkerContext>;
  try {
    context = captureMaxStateWorkerContext(
      resolveInstalledPluginIndexStateDatabaseOptions(options),
    );
  } catch (error) {
    return async () => {
      throw error;
    };
  }
  return async (publication) => {
    if (isArtifactPreservingStateRead()) {
      return false;
    }
    const { runMaxStateWorkerOperation } =
      await import("../state/max-state-worker-store.js");
    return (
      (await runMaxStateWorkerOperation(
        context,
        (scope) =>
          scope.execute({ type: "plugins.metadata.sourceAdmission.publish", input: publication }),
        { existingOnly: true },
      )) ?? false
    );
  };
}
