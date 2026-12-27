import { createAbortError } from "../../infra/abort-signal.js";
import { withMaxAgentDatabaseReadOnly } from "../../state/max-agent-db-readonly.js";
import { isAgentDatabaseClosing } from "../../state/max-agent-db-resources.js";
import {
  resolveMaxAgentSqlitePath,
  type MaxAgentDatabaseOptions,
} from "../../state/max-agent-db.js";
import {
  captureMaxAgentDatabaseExecutionAsync,
  supportsMaxAgentDatabaseExecution,
} from "../../state/max-agent-execution.js";
import { sessionTranscriptIndexNeedsReconcile } from "./session-transcript-index.js";
import { sessionStoreLane } from "./session-transcript-worker-resources.js";
import { withSessionHistoryWorkerDatabase } from "./session-transcript-worker-runtime.js";

export type SessionTranscriptReconcileParams = MaxAgentDatabaseOptions & {
  preferredSessionId?: string;
  assertCurrent?: () => void;
  signal?: AbortSignal;
};

export type PreparedReconcileParams = SessionTranscriptReconcileParams & {
  env: NodeJS.ProcessEnv;
};
export function prepareReconcileParams(
  params: SessionTranscriptReconcileParams,
): PreparedReconcileParams {
  const path = resolveMaxAgentSqlitePath(params);
  return {
    ...params,
    path,
    env: { ...(params.env ?? process.env) },
  };
}

export async function readSessionTranscriptProjectionStatus(
  databaseOptions: PreparedReconcileParams,
  sessionId: string,
  abortSignal?: AbortSignal,
): Promise<boolean> {
  if (supportsMaxAgentDatabaseExecution(databaseOptions)) {
    const closing = isAgentDatabaseClosing({
      agentId: databaseOptions.agentId,
      path: resolveMaxAgentSqlitePath(databaseOptions),
    });
    if (closing) {
      if (abortSignal?.aborted) {
        throw createAbortError("Operation aborted", { cause: abortSignal.reason });
      }
      return false;
    }
    const execution = await captureMaxAgentDatabaseExecutionAsync(databaseOptions);
    try {
      execution.assertCurrent();
      return await withSessionHistoryWorkerDatabase(
        databaseOptions,
        (owner) => owner.readProjectionStatus({ env: databaseOptions.env, sessionId }, abortSignal),
        sessionStoreLane,
      );
    } finally {
      await execution.release();
    }
  }
  const pending = withMaxAgentDatabaseReadOnly(
    ({ db }) => sessionTranscriptIndexNeedsReconcile(db, sessionId),
    databaseOptions,
  );
  return pending.found && pending.value;
}
