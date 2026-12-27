import { openAuroIdDocumentConfig } from "./max-id-document.ts";

export function hasEmbedderTransport(): boolean {
  return (
    typeof window !== "undefined" &&
    window["__maxTransport"] !== undefined &&
    openAuroIdDocumentConfig() !== null
  );
}

export function isRemoteControlUiIngress(): boolean {
  return (
    typeof document !== "undefined" &&
    document.documentElement.getAttribute("data-max-remote-ingress") === "true"
  );
}
