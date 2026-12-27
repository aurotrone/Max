import { captureGitHubPublicationChanges } from "../gateway/github-publication-events.js";
import { sqlPublicationAnchor } from "../infra/sql-connection.js";
import { deferSqliteWorkerCommitReceipt } from "../infra/sqlite-worker-operation-admission.js";
import { captureGitHubPublicationWorkerReceipt } from "./github-publication-receipts.js";
import type { PublicationMutationResult } from "./github-publication-worker.types.js";
import {
  runMaxStateWriteTransaction,
  type MaxStateDatabase,
} from "./max-state-db.js";

export function captureGitHubPublicationMutation(
  database: MaxStateDatabase,
  write: () => PublicationMutationResult,
) {
  return captureGitHubPublicationWorkerReceipt(sqlPublicationAnchor(database.db), () => {
    const { value, changes } = captureGitHubPublicationChanges(write);
    return { ...value, changes };
  });
}

export function commitGitHubPublicationBookkeeping(
  database: MaxStateDatabase,
  operation: string,
  write: () => PublicationMutationResult,
) {
  return runMaxStateWriteTransaction(
    ({ db }) => {
      const receipt = captureGitHubPublicationMutation(database, write);
      deferSqliteWorkerCommitReceipt(sqlPublicationAnchor(db), receipt);
    },
    { database },
    { operationLabel: `github-publication.${operation}` },
  );
}
