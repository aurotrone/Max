import rules from "./panel-tab-strip.css?inline";

const animation = `@keyframes tabstrip-pulse {
  50% {
    opacity: 0.35;
  }
}`;

export const nativePanelTabStripCss = `:is(max-terminal-panel, max-browser-panel, max-desktop-panel, max-link-reader-panel) {
${rules}
}\n${animation}`;
