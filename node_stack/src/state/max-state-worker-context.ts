import { AsyncLocalStorage } from "node:async_hooks";
import path from "node:path";
import { cloneEnvWithPlatformSemantics } from "../config/config-env-vars.js";
import { resolveStateDir } from "../config/state-dir.js";
import type { DatabasePathIdentity } from "../infra/sqlite-worker-identity.js";
import { isStateDatabaseReadAdmissionInvalidatedError } from "./max-state-db-async-lifecycle.js";
import {
  captureMaxStateDatabaseReadAdmission,
  openAuroStateDatabaseCache,
} from "./max-state-db-cache.js";
import { resolveMaxStateSqlitePath } from "./max-state-db.paths.js";
import {
  captureMaxStateReadContextWithAdmission,
  captureMaxStateReadWorkerContextWithAdmission,
  captureMaxStateWorkerContextWithAdmission,
} from "./max-state-worker-context.capture.js";
import type { MaxStateWorkerContext } from "./max-state-worker-context.types.js";

export type MaxStateReadContext = ReturnType<
  typeof captureMaxStateReadContextWithAdmission
>;

export function captureMaxStateReadContext(
  pathname = resolveMaxStateSqlitePath(),
  preparedIdentity?: DatabasePathIdentity,
): MaxStateReadContext {
  return captureMaxStateReadContextWithAdmission(
    pathname,
    captureMaxStateDatabaseReadAdmission,
    openAuroStateDatabaseCache.getKnownMaxStateDatabaseIdentity,
    preparedIdentity,
  );
}

export function captureMaxStateReadWorkerContext(
  options: { path?: string; env?: NodeJS.ProcessEnv } = {},
): MaxStateWorkerContext {
  return captureMaxStateReadWorkerContextWithAdmission(
    options,
    captureMaxStateDatabaseReadAdmission,
    openAuroStateDatabaseCache.getKnownMaxStateDatabaseIdentity,
  );
}

export function prepareMaxStateReadSource(input: { path: string; env?: NodeJS.ProcessEnv }) {
  const env = cloneEnvWithPlatformSemantics(input.env ?? process.env);
  env.MAX_STATE_DIR = resolveStateDir(env);
  const options = { path: path.resolve(input.path), env };
  const inSourceContext = AsyncLocalStorage.snapshot();
  const original = captureMaxStateReadContext(options.path);
  let context = original;
  let worker: MaxStateWorkerContext | undefined;

  const refresh = () => {
    original.maintenanceScope?.assertAdmission();
    if (!original.admission.identity.key.startsWith("file:")) {
      original.admission.assertCurrent();
    }
    const next = captureMaxStateReadContext(options.path);
    const source = original.admission.identity;
    if (
      next.admission.identity.key !== source.key ||
      next.admission.identity.birthtime !== source.birthtime ||
      next.maintenanceScope !== original.maintenanceScope ||
      next.existingSchemaPath !== original.existingSchemaPath ||
      next.gatewayServiceInstallation !== original.gatewayServiceInstallation
    ) {
      throw new Error("Prepared state read source changed before read admission");
    }
    return (context = next);
  };
  const current = () => {
    context.maintenanceScope?.assertAdmission();
    try {
      context.admission.assertCurrent();
      if (context.admission.identity.key.startsWith("file:")) {
        return context;
      }
    } catch (error) {
      if (!isStateDatabaseReadAdmissionInvalidatedError(error)) {
        throw error;
      }
    }
    return inSourceContext(refresh);
  };
  const prepareWorker = () => {
    const next = refresh();
    worker ??= captureMaxStateWorkerContext(options);
    if (worker.admission !== next.admission) {
      worker = { ...worker, ...next };
    }
    return worker;
  };
  return {
    current,
    workerContext: () => inSourceContext(prepareWorker),
    withCurrent<T>(consume: (context: MaxStateWorkerContext) => T): T {
      return inSourceContext(() => consume(prepareWorker()));
    },
  };
}

export function captureMaxStateWorkerContext(
  options: Parameters<typeof captureMaxStateWorkerContextWithAdmission>[0] = {},
): MaxStateWorkerContext {
  return captureMaxStateWorkerContextWithAdmission(
    options,
    captureMaxStateDatabaseReadAdmission,
    openAuroStateDatabaseCache.getKnownMaxStateDatabaseIdentity,
  );
}
