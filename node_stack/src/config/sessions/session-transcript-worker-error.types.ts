import type { MaxStateWorkerErrorPayload } from "../../state/max-state-worker-error.js";
import type { SessionTranscriptStorageUnavailableError } from "./session-transcript-projection-error.js";

export type SessionTranscriptWorkerReadError =
  | { kind: "read-error"; message: string; payload: MaxStateWorkerErrorPayload }
  | { kind: "cold"; sessionId: string }
  | { kind: "projection"; sessionId: string; reason?: "window-changed" }
  | { kind: "fence"; message: string }
  | { kind: "syntax"; message: string }
  | { kind: "jsonl-budget"; message: string }
  | { kind: "storage"; reason?: SessionTranscriptStorageUnavailableError["reason"] };
