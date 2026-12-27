import { afterEach, expect, vi } from "vitest";
import { useAutoCleanupTempDirTracker } from "../../test/helpers/temp-dir.js";
import { isSessionStoreTopologyChange, sessionChanges } from "../sessions/session-row-changes.js";
import type { MaxAgentDatabaseRegistrationCommit } from "./max-agent-db-contract.js";
import * as registryListing from "./max-agent-db-registry-listing.js";
import {
  closeMaxAgentDatabasesAsync,
  closeMaxAgentDatabasesForTest,
  resolveMaxAgentSqlitePath,
} from "./max-agent-db.js";
import {
  captureMaxStateDatabaseReadAdmission,
  closeMaxStateDatabaseAsync,
} from "./max-state-db-cache.js";
import {
  closeMaxStateDatabaseForTest,
  openMaxStateDatabase,
} from "./max-state-db.js";

export function useRegistrationFixture(beforeCleanup = () => {}) {
  const subscriptions = new Set<() => void>();
  const tempDirs = useAutoCleanupTempDirTracker((cleanup) =>
    afterEach(async () => {
      beforeCleanup();
      for (const stop of subscriptions) {
        stop();
      }
      subscriptions.clear();
      vi.restoreAllMocks();
      await closeMaxAgentDatabasesAsync();
      await closeMaxStateDatabaseAsync();
      closeMaxAgentDatabasesForTest();
      closeMaxStateDatabaseForTest();
      cleanup();
    }),
  );
  function createFixture(
    env = { MAX_STATE_DIR: tempDirs.make("max-registration-commit-") },
  ) {
    const shared = openMaxStateDatabase({ env });
    const options = { agentId: "registration-commit", env };
    const target = { ...options, path: resolveMaxAgentSqlitePath(options) };
    const admission = captureMaxStateDatabaseReadAdmission(shared.path);
    const receipt: MaxAgentDatabaseRegistrationCommit = {
      agentId: target.agentId,
      agentPath: target.path,
      stateDatabasePath: shared.path,
      stateDatabaseIdentity: admission.identity.key,
    };
    const registrations = () => registryListing.readRegisteredAgentDatabases({ env }, false);
    const capture = (
      overrides: Partial<
        Parameters<typeof registryListing.captureMaxAgentDatabaseRegistration>[0]
      > = {},
    ) =>
      registryListing.captureMaxAgentDatabaseRegistration({
        agentId: target.agentId,
        agentPath: target.path,
        admission,
        ...overrides,
      });
    const entries = [expect.objectContaining({ agentId: target.agentId, path: target.path })];
    return { env, shared, target, admission, receipt, registrations, capture, entries };
  }
  function observeStores(database: ReturnType<typeof openMaxStateDatabase>) {
    const trace: Array<{ kind: "commit" | "stores"; inTransaction: boolean }> = [];
    const facts: boolean[] = [];
    subscriptions.add(
      sessionChanges.subscribeFacts((change) => {
        if (isSessionStoreTopologyChange(change)) {
          facts.push(registryListing.isMaxAgentDatabaseRegistryChange(change));
        }
      }),
    );
    const stop = sessionChanges.subscribe((change) => {
      if (isSessionStoreTopologyChange(change)) {
        trace.push({ kind: "stores", inTransaction: database.db.isTransaction });
      }
    });
    subscriptions.add(stop);
    return { trace, stop, facts };
  }
  return { createFixture, observeStores };
}
