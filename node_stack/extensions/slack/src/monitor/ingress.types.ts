import type { ChannelIngressMonitorLifecycle } from "max/plugin-sdk/channel-outbound";

export type SlackIngressTurnLifecycle = Omit<
  ChannelIngressMonitorLifecycle,
  "onAdoptionFinalizing" | "abortSignal"
> & {
  abortSignal?: AbortSignal;
  onSessionRouted?: (sessionKey: string, onWaiting?: () => void) => Promise<void>;
  onDebounceBuffered?: () => { laneKey: string; lifecycle: ChannelIngressMonitorLifecycle };
  debouncePredecessor?: Promise<boolean>;
  onDispatchWaiting?: () => void;
};
