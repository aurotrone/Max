import type { SessionManager } from "max/plugin-sdk/agent-sessions";
import { expectTypeOf } from "vitest";

expectTypeOf<SessionManager["persist"]>().toBeFunction();

expectTypeOf<typeof import("max/plugin-sdk/agent-sessions")>().not.toHaveProperty(
  "prepareSessionToolResult",
);
expectTypeOf<typeof import("max/plugin-sdk/agent-sessions")>().not.toHaveProperty(
  "setSessionToolResultPreparer",
);
