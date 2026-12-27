import type { Page } from "playwright";

export async function installNativeEmbed(
  page: Page,
  host: { platform: "ios" | "macos" | "android"; formFactor: "phone" | "pad" | "desktop" },
): Promise<void> {
  await page.addInitScript((embed) => {
    Object.assign(window, { __MAX_NATIVE_EMBED__: embed });
  }, host);
}

export async function installNativeWebChrome(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const nativeWindow = window as Window & {
      __MAX_NATIVE_WEB_CHROME__?: boolean;
      __MAX_NATIVE_HISTORY__?: { canGoBack: boolean; canGoForward: boolean };
    };
    nativeWindow["__MAX_NATIVE_WEB_CHROME__"] = true;
    nativeWindow["__MAX_NATIVE_HISTORY__"] = {
      canGoBack: false,
      canGoForward: false,
    };
    const stamp = () => {
      document.documentElement.classList.add("max-native-macos", "max-native-web-chrome");
      document.documentElement.style.setProperty("--max-native-titlebar-height", "40px");
      const style = document.createElement("style");
      style.id = "max-native-macos-chrome";
      style.textContent = `@media (min-width: 700px) {
        html.max-native-macos .sidebar-shell,
        html.max-native-macos .settings-sidebar__header {
          padding-top: max(14px, var(--max-native-titlebar-height)) !important;
        }
      }`;
      (document.head ?? document.documentElement).appendChild(style);
    };
    if (document.documentElement) {
      stamp();
    } else {
      document.addEventListener("DOMContentLoaded", stamp);
    }
  });
}
