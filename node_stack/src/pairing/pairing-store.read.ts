import { executeExistingMaxStateRead } from "../state/max-state-db-readonly.js";
import { captureMaxStateReadWorkerContext } from "../state/max-state-worker-context.js";
import { resolveAllowFromAccountId, safeChannelKey } from "./pairing-store-keys.js";
import type { PairingChannel } from "./pairing-store.types.js";

export async function readChannelAllowFromStore(
  channel: PairingChannel,
  env: NodeJS.ProcessEnv = process.env,
  accountId?: string,
): Promise<string[]> {
  const resolvedAccountId = resolveAllowFromAccountId(accountId);
  const channelKey = safeChannelKey(channel);
  const context = captureMaxStateReadWorkerContext({ env });
  const result = await executeExistingMaxStateRead(
    { path: context.admission.databasePath, env: context.environment },
    { type: "pairing.allowFrom", input: { channel: channelKey, accountId: resolvedAccountId } },
    { context, current: true },
  );
  if (result === undefined) {
    const allowFrom: Record<string, string[]> = {};
    return (allowFrom[resolvedAccountId] ?? []).slice();
  }
  return result.entries;
}
