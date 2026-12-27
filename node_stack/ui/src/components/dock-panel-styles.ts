import rules from "./dock-panel.css?inline";

export const nativeDockPanelCss = `:is(max-terminal-panel, max-browser-panel, max-desktop-panel, max-link-reader-panel) {
${rules
  .replace(/:host(?:\(([^)]+)\))?/gu, "&$1")
  .replace(/:is\(\.bp,\s*\.tp\)/gu, ":where(.bp, .tp)")}
}`;
