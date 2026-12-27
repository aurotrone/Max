import type { MaxAgentDatabase } from "../../state/max-agent-db-contract.js";
import type { SessionEntryReplacementPublication } from "./session-accessor.sqlite-entry-cache.types.js";
import type { SqliteLifecycleTargetSnapshot } from "./session-accessor.sqlite-entry-equality.js";
import type { SessionActorVersion } from "./session-actor-state.types.js";
import { readSessionActorTransactionState } from "./session-actor-transaction.js";
import type {
  SessionEntryPatchCommitted,
  SessionEntryPatchGuard,
} from "./session-entry-patch.types.js";
import type { SessionEntryWritePostimages } from "./session-entry-write-postimage.js";
import type { SessionParticipantRecord } from "./session-membership-facts.types.js";

type PrepareEntryPatch = (
  database: MaxAgentDatabase,
  sessionKey: string,
) =>
  | {
      snapshot(): SqliteLifecycleTargetSnapshot[number];
      readPredicate: (predicate: SessionEntryPatchGuard["shouldCommitIf"]) => {
        matches: boolean;
        transcriptPredicate?: SessionEntryPatchCommitted["transcriptPredicate"];
      };
      publish(
        postimages: SessionEntryWritePostimages,
        publication: SessionEntryReplacementPublication,
      ): void;
    }
  | undefined;

const owners = new WeakMap<MaxAgentDatabase["db"], PrepareEntryPatch>();
type ParticipantDatabase = Pick<MaxAgentDatabase, "db">;
type ParticipantOwner = {
  read: (
    database: ParticipantDatabase,
    sessionKey: string,
  ) => readonly SessionParticipantRecord[] | undefined;
  prepare: (
    database: ParticipantDatabase,
    sessionKey: string,
    singleStatement?: boolean,
  ) =>
    | {
        version: SessionActorVersion;
        publish(participants: SessionParticipantRecord[]): void;
      }
    | undefined;
};
const participantOwners = new WeakMap<MaxAgentDatabase["db"], ParticipantOwner>();

export function registerSessionActorParticipantOwner(
  database: ParticipantDatabase,
  owner: ParticipantOwner,
): void {
  participantOwners.set(database.db, owner);
}

export function readSessionActorParticipants(
  database: ParticipantDatabase,
  sessionKey: string,
): SessionParticipantRecord[] | undefined {
  const transaction = readSessionActorTransactionState(database, { sessionKey });
  const participants =
    transaction?.hot.target.sessionKey === sessionKey
      ? transaction.hot.participants
      : participantOwners.get(database.db)?.read(database, sessionKey);
  return participants && structuredClone([...participants]);
}

export function prepareSessionActorParticipantUpdate(
  database: ParticipantDatabase,
  sessionKey: string,
  singleStatement = false,
) {
  return participantOwners.get(database.db)?.prepare(database, sessionKey, singleStatement);
}

export function registerSessionActorEntryPatchOwner(
  database: MaxAgentDatabase,
  prepare: PrepareEntryPatch,
): void {
  owners.set(database.db, prepare);
}

export function prepareSessionActorEntryPatch(database: MaxAgentDatabase, sessionKey: string) {
  return owners.get(database.db)?.(database, sessionKey);
}
