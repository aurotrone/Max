import {
  createRetainedOperation,
  type RetainedOperation,
} from "@max/worker-runtime/lifecycle";
import type {
  MaxStateReadAuthority,
  MaxStateReadLocation,
  MaxStateReadOutcome,
} from "./max-state-read.types.js";

export function observeAsyncFixture<T>(run: () => Promise<T>): RetainedOperation<T> {
  const completion = createRetainedOperation<T>(() => undefined);
  try {
    void run().then(completion.resolve, completion.reject);
  } catch (error) {
    completion.reject(error);
  }
  return completion.operation;
}

export function retainFixturePreparation<T>(preparation: RetainedOperation<T>) {
  const close = createRetainedOperation<void>(() => {
    if (preparation.read().status !== "pending") {
      close.resolve(undefined);
    }
  });
  void preparation.result.then(
    () => close.operation.service(),
    () => close.operation.service(),
  );
  return { ...preparation, startClose: () => close.operation };
}

export function createReadWorkerFixture(
  read: (
    source: MaxStateReadLocation,
    authority: MaxStateReadAuthority,
  ) => Promise<MaxStateReadOutcome>,
  close: () => Promise<void>,
) {
  return {
    captureMaxStateReadSource: () => ({
      createTransport: () => ({
        startRead: async (
          source: MaxStateReadLocation,
          authority: MaxStateReadAuthority,
        ) => {
          authority.assertCurrent();
          return await read(source, authority);
        },
        startValidateFresh: async (
          _context: MaxStateReadLocation["context"],
          authority: MaxStateReadAuthority,
        ) => authority.assertCurrent(),
        startClose: close,
      }),
      own: () => () => {},
    }),
  };
}
