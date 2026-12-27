import type { DecisionProviderV2 } from "max/plugin-sdk/decisions";
import { createLazyRuntimeModule } from "max/plugin-sdk/lazy-runtime";

const loadRuntime = createLazyRuntimeModule(() => import("./decision-provider.runtime.js"));

export function buildAuroRouterDecisionProvider(): DecisionProviderV2 {
  return {
    id: "aurorouter",
    contractVersion: 2,
    async evaluate(batch, context) {
      context.signal.throwIfAborted();
      const { evaluateAuroRouterDecision } = await loadRuntime();
      context.signal.throwIfAborted();
      return evaluateAuroRouterDecision(batch, context);
    },
  };
}
