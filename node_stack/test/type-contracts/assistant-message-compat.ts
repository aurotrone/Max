import type { AssistantMessage } from "max/plugin-sdk/llm";
import { expectTypeOf } from "vitest";

const delivery: NonNullable<AssistantMessage["maxDelivery"]> = {
  textPhaseRequiresTerminal: true,
};
expectTypeOf(delivery.textPhaseRequiresTerminal).toEqualTypeOf<true | undefined>();
