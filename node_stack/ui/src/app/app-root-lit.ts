import type { JSX as SolidJSX } from "@solidjs/web";
import { listen } from "../lib/reactive/listener.ts";
import { isNativeWebChromeHost } from "./native-web-chrome.ts";

type RootElementAttributes = SolidJSX.HTMLAttributes<HTMLElement> & {
  [key: `prop:${string}`]: unknown;
};
declare module "@solidjs/web" {
  namespace JSX {
    interface IntrinsicElements {
      "max-tooltip-provider": RootElementAttributes;
      "max-gateway-url-confirmation": RootElementAttributes;
      "max-browser-document": RootElementAttributes;
      "max-board-document": RootElementAttributes;
      "max-login-gate": RootElementAttributes;
      "max-approval-page": RootElementAttributes;
      "max-question-page": RootElementAttributes;
      "max-session-progress-hovercard-provider": RootElementAttributes;
    }
  }
}

export function createLegacyFocusEscape(close: () => void): (label: string) => HTMLElement | null {
  let button: HTMLButtonElement | undefined;
  return (label) => {
    if (isNativeWebChromeHost()) {
      return null;
    }
    if (!button) {
      button = document.createElement("button");
      button.className = "btn btn--ghost";
      button.type = "button";
      listen(button, "click", close);
    }
    button.textContent = label;
    return button;
  };
}
