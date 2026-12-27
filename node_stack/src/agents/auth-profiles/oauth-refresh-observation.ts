import { retainCurrentWorkerNativeSection } from "@max/worker-runtime/worker";

export function beginOAuthRefreshObservation() {
  return { finish: retainCurrentWorkerNativeSection() };
}
