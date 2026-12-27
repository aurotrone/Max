import { vi } from "vitest";
import * as stateWorker from "../../state/max-state-worker-store.js";
import type { DomainScope } from "../../state/max-state-worker-store.types.js";

type OperationOptions = Parameters<typeof stateWorker.runMaxStateWorkerOperation>[2];

export function interceptWorktreeWorkerOperation(
  intercept: (execute: DomainScope["execute"]) => DomainScope["execute"],
  configure?: (options: OperationOptions) => OperationOptions,
) {
  const run = stateWorker.runMaxStateWorkerOperation;
  return vi
    .spyOn(stateWorker, "runMaxStateWorkerOperation")
    .mockImplementation((context, operation, options) =>
      run(
        context,
        (scope) => operation({ execute: intercept(scope.execute.bind(scope)) }),
        configure ? configure(options) : options,
      ),
    );
}
