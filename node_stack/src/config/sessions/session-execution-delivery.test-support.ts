import type {
  AgentDatabaseExecutionScope,
  MaxAgentDatabaseExecution,
} from "../../state/max-agent-execution-contract.js";

type ExecutionModule = typeof import("../../state/max-agent-execution.js");

export function decorateSessionExecutionCaptures(
  actual: ExecutionModule,
  decorateWorker: (worker: AgentDatabaseExecutionScope) => AgentDatabaseExecutionScope,
  release?: (owner: MaxAgentDatabaseExecution) => Promise<void>,
): Pick<
  ExecutionModule,
  "captureMaxAgentDatabaseExecution" | "captureMaxAgentDatabaseExecutionAsync"
> {
  const decorate = <Execution extends MaxAgentDatabaseExecution>(
    owner: Execution,
  ): Execution => ({
    ...owner,
    get fileIdentity() {
      return owner.fileIdentity;
    },
    runExisting: (source, operation, options) =>
      owner.runExisting(source, (worker) => operation(decorateWorker(worker)), options),
    ...(release ? { release: () => release(owner) } : {}),
  });
  return {
    captureMaxAgentDatabaseExecution: (
      ...args: Parameters<typeof actual.captureMaxAgentDatabaseExecution>
    ) => decorate(actual.captureMaxAgentDatabaseExecution(...args)),
    captureMaxAgentDatabaseExecutionAsync: async (
      ...args: Parameters<typeof actual.captureMaxAgentDatabaseExecutionAsync>
    ) => decorate(await actual.captureMaxAgentDatabaseExecutionAsync(...args)),
  };
}
