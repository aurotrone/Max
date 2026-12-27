import { AsyncLocalStorage } from "node:async_hooks";
import { resolveGlobalSingleton } from "max/plugin-sdk/global-singleton";

const requestAuthority = resolveGlobalSingleton(
  Symbol.for("max.discord.requestAuthority"),
  () => new AsyncLocalStorage<() => void>(),
);

export function withDiscordRequestAuthority<T>(
  assertCurrent: (() => void) | undefined,
  run: () => T,
): T {
  if (!assertCurrent) {
    return run();
  }
  const inherited = requestAuthority.getStore();
  return requestAuthority.run(
    inherited && inherited !== assertCurrent
      ? () => {
          inherited();
          assertCurrent();
        }
      : assertCurrent,
    run,
  );
}

export function captureDiscordRequestAuthority(): (() => void) | undefined {
  return requestAuthority.getStore();
}
