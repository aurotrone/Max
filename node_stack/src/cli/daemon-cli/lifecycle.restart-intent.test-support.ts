import { vi } from "vitest";
import * as existingWrites from "../../state/max-state-db-existing-write.js";

export function beforeIntentWriteAdmission(operation: () => void) {
  const write = existingWrites.runExistingMaxStateWriteTransaction;
  vi.spyOn(existingWrites, "runExistingMaxStateWriteTransaction").mockImplementation(
    (mutate, options, contract) => {
      if (contract.operationLabel === "gateway.restart-intent.write") {
        operation();
      }
      return write(mutate, options, contract);
    },
  );
}
