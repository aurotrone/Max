import { onTestFinished, vi } from "vitest";
import type { createMaxCodingToolsInternalAsync } from "../../../agents/agent-tools.async.js";
import type { createMaxCodingToolsInternal } from "../../../agents/agent-tools.js";

type ToolsFactory = typeof createMaxCodingToolsInternal;
let createTools: typeof createMaxCodingToolsInternalAsync | undefined;
const factories = new Map<string, ToolsFactory>();

export async function setHostToolFactoryForTest(
  params: { runId: string },
  factory: ToolsFactory,
): Promise<void> {
  const agentTools = await import("../../../agents/agent-tools.async.js");
  const actual = (createTools ??= agentTools.createMaxCodingToolsInternalAsync);
  factories.set(params.runId, factory);
  const spy = vi
    .spyOn(agentTools, "createMaxCodingToolsInternalAsync")
    .mockImplementation(async (...args) => {
      const runFactory = args[0]?.runId ? factories.get(args[0].runId) : undefined;
      return runFactory ? runFactory(args[0], args[1], args[2], args[3]) : await actual(...args);
    });
  onTestFinished(() => {
    factories.clear();
    spy.mockRestore();
  });
}
