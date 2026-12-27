import type { MaxAgentDatabaseIdentity } from "../../state/max-agent-db-identity.js";

export type SessionEntryReadSource = Readonly<{ agentId: string; path: string }>;

export type CapturedSessionEntryReadSource = SessionEntryReadSource &
  Readonly<{
    databaseIdentity: MaxAgentDatabaseIdentity;
    databaseBirthtime?: string;
  }>;

export type SessionIdentityEvidenceIdentity = {
  sessionId: string;
  sessionKey?: string;
};

export type SessionIdentityEvidenceResult =
  | { status: "current"; sessionKey: string }
  | { status: "absent" }
  | {
      status: "unknown";
      reason: "ambiguous" | "read-failed" | "row-invalid" | "schema-missing";
    };
