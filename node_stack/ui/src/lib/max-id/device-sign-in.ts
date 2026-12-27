import type { GatewayBrowserClient } from "../../api/gateway.ts";
import { listen } from "../reactive/listener.ts";
import { keepMaxIdDeviceSignIn, readMaxIdSignOutGeneration } from "./account.ts";
import type { MaxIdSignedIn } from "./types.ts";

export type MaxIdDeviceSignIn = {
  state: string;
  userCode: string;
  verificationUri: string;
  verificationUriComplete: string | null;
  expiresAt: number;
  interval: number;
  signOutGeneration: string | null | undefined;
};

export async function beginMaxIdDeviceSignIn(
  client: GatewayBrowserClient,
): Promise<MaxIdDeviceSignIn> {
  const signOutGeneration = readMaxIdSignOutGeneration();
  const started = await client.request<Omit<MaxIdDeviceSignIn, "signOutGeneration">>(
    "maxId.account",
    { action: "device_begin" },
  );
  if (readMaxIdSignOutGeneration() !== signOutGeneration) {
    throw new Error("You signed out while sign-in was in progress. Start again.");
  }
  return { ...started, signOutGeneration };
}

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error("Sign-in was cancelled.", { cause: signal.reason }));
      return;
    }
    const stop = listen(
      signal,
      "abort",
      () => {
        window.clearTimeout(timer);
        reject(new Error("Sign-in was cancelled.", { cause: signal.reason }));
      },
      { once: true },
    );
    const timer = window.setTimeout(() => {
      stop();
      resolve();
    }, ms);
  });
}

export type MaxIdLinkOutcome =
  | "linked"
  | "linked_elsewhere"
  | "link_approval_required"
  | "profile_linked"
  | "profile_changed"
  | "owner_profile";

export async function finishMaxIdDeviceSignIn(params: {
  client: GatewayBrowserClient;
  started: MaxIdDeviceSignIn;
  basePath: string;
  signal: AbortSignal;
  link?: boolean;
}): Promise<{ signedIn: MaxIdSignedIn; link?: MaxIdLinkOutcome }> {
  const assertCurrent = () => {
    params.signal.throwIfAborted();
    if (readMaxIdSignOutGeneration() !== params.started.signOutGeneration) {
      throw new Error("You signed out while sign-in was in progress. Start again.");
    }
  };
  let interval = params.started.interval;
  for (;;) {
    if (Date.now() >= params.started.expiresAt) {
      throw new Error("Sign-in timed out. Try again.");
    }
    await pause(interval * 1000, params.signal);
    assertCurrent();
    const result = await params.client.request<
      | { pending: true; interval: number }
      | {
          account: Omit<MaxIdSignedIn, "idToken">;
          idToken: string;
          link?: MaxIdLinkOutcome;
        }
    >("maxId.account", {
      action: "device_poll",
      state: params.started.state,
      ...(params.link ? { link: true } : {}),
    });
    assertCurrent();
    if ("pending" in result) {
      interval = result.interval;
      continue;
    }
    const signedIn = { ...result.account, idToken: result.idToken };
    keepMaxIdDeviceSignIn(
      signedIn,
      new URL(params.started.verificationUri).origin,
      params.basePath,
    );
    return { signedIn, ...(result.link ? { link: result.link } : {}) };
  }
}
