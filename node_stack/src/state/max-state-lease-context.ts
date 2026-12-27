import type { EngineConnection } from "../infra/sql-connection.js";
import type {
  MaxStateLeaseAcquisition,
  MaxStateLeaseIdentity,
} from "./max-state-lease.types.js";

export type MaxStateLeaseContext = {
  signal: AbortSignal;
  assertCurrent(this: void): void;
  renew?(this: void): void;
  assertOwned(this: void): void;
  assertOwnedAsync?(this: void): Promise<void>;
  assertOwnedInTransaction(database: EngineConnection): void;
  holdWriteFence?(
    this: void,
    database: EngineConnection,
  ): { renew(): string | undefined } | undefined;
};

export type MaxStateAsyncLeaseContext = {
  signal: AbortSignal;
  assertCurrent(this: void): void;
  assertOwned(): Promise<void>;
  renew(): Promise<void>;
};

export type MaxStateWorkerLeaseContext =
  | MaxStateLeaseContext
  | MaxStateAsyncLeaseContext;

export type MaxStateLeasePreparedCommand = "plugins.metadata.index.refresh";

export type MaxStateLeaseLifecycleOperations = {
  "stateLease.acquire": {
    input: {
      identity: MaxStateLeaseIdentity;
      leaseMs: number;
      operationLabel: string;
      prepareCommand?: MaxStateLeasePreparedCommand;
      observeExpiry?: true;
      schemaPolicy?: "existing";
      processBound?: boolean;
    };
    output: MaxStateLeaseAcquisition;
  };
  "stateLease.verify": {
    input: { identity: MaxStateLeaseIdentity };
    output: number;
  };
  "stateLease.renew": {
    input: {
      identity: MaxStateLeaseIdentity;
      leaseMs: number;
      operationLabel: string;
    };
    output: number;
  };
  "stateLease.release": {
    input: {
      identity: MaxStateLeaseIdentity;
      operationLabel: string;
      databaseIdentity: string;
    };
    output: void;
  };
};
