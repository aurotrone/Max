import type { MaxStateWorkerContext } from "../../state/max-state-worker-context.types.js";
import type { ConversationRef, SessionBindingRecord } from "./session-binding.types.js";

export const nativeSessionBindingSelection = Symbol.for("max.sessionBinding.nativeSelection");

export const nativeSessionBindingListBySessions = Symbol.for(
  "max.sessionBinding.nativeListBySessions",
);

export const nativeSessionBindingInspection = Symbol.for(
  "max.sessionBinding.nativeInspection",
);

export type NativeSessionBindingReads = {
  [nativeSessionBindingSelection]?: (
    refs: readonly ConversationRef[],
  ) => Promise<ReadonlyArray<SessionBindingRecord | null>>;
  [nativeSessionBindingListBySessions]?: (
    targetSessionKeys: readonly string[],
    context: MaxStateWorkerContext,
  ) => Promise<SessionBindingRecord[][]>;
  [nativeSessionBindingInspection]?: {
    capture(ref: ConversationRef): ConversationRef | null;
    assertCurrent(): void;
  };
};

export const expectedCurrentSessionBinding = Symbol.for("max.sessionBinding.expectedCurrent");
export type CurrentSessionBindingExpectation = {
  [expectedCurrentSessionBinding]?: SessionBindingRecord | null;
};
