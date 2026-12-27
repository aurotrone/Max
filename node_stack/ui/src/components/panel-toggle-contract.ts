import type { UiCommandParams } from "@max/gateway-protocol";
import {
  KEYBOARD_SHORTCUT_COMBOS,
  matchesShortcutCombo,
} from "../lib/keyboard-shortcut-contract.ts";

export const TERMINAL_PANEL_TOGGLE_EVENT = "max:terminal-toggle";
export const TERMINAL_PANEL_DOCK_BOTTOM_EVENT = "max:terminal-dock-bottom";
export const BROWSER_PANEL_TOGGLE_EVENT = "max:browser-toggle";
export const DESKTOP_PANEL_TOGGLE_EVENT = "max:desktop-toggle";
export const PORTAL_PANEL_TOGGLE_EVENT = "max:portal-toggle";
export const HOME_PANEL_TOGGLE_EVENT = "max:home-toggle";
export const CUSTODIAN_PANEL_TOGGLE_EVENT = "max:custodian-toggle";
export const DEBUG_OVERLAY_REQUEST_EVENT = "max:debug-overlay-request";
export const KEYBOARD_SHORTCUTS_REQUEST_EVENT = "max:keyboard-shortcuts-request";
export const LINK_READER_PANEL_TOGGLE_EVENT = "max:link-reader-panel-toggle";
export type LinkReaderPanelToggleDetail = {
  url?: string;
  newTab?: boolean;
  open?: boolean;
  trigger?: HTMLElement;
  activation?: "keyboard" | "touch";
  agentId?: string;
};

export const PLUGIN_PANEL_TOGGLE_EVENT = "max:plugin-panel-toggle";

export type PluginPanelToggleDetail = {
  pluginId: string;
  panelId: string;
  sessionKey: string;
  agentId?: string;
  open: boolean;
  dock?: "bottom" | "right";
  expanded?: boolean;
};

export const UI_COMMAND_EVENT = "max:ui-command";

export type UiCommandDetail = UiCommandParams;

export type TerminalPanelToggleDetail = {
  agentId?: string | null;
  dock?: "bottom" | "right";
  expanded?: boolean;
  newSession?: boolean;
  open?: boolean;
  terminalSessionId?: string;
  agentOwned?: boolean;
};

export type BrowserPanelToggleDetail = {
  dock?: "bottom" | "right";
  expanded?: boolean;
  newTab?: boolean;
  open?: boolean;
  url?: string;
  native?: boolean;
};

export type DesktopPanelToggleDetail = {
  dock?: "bottom" | "right";
  expanded?: boolean;
  open?: boolean;
  environmentId?: string;
};

export type PortalPanelToggleDetail = {
  requestId?: string;
  dock?: "bottom" | "right";
  expanded?: boolean;
  open?: boolean;
  portalId?: string;
  environmentId?: string;
};

export function isTerminalPanelShortcut(event: KeyboardEvent): boolean {
  return matchesShortcutCombo(KEYBOARD_SHORTCUT_COMBOS.terminalPanel, event);
}

export function isHomePanelShortcut(event: KeyboardEvent): boolean {
  return matchesShortcutCombo(KEYBOARD_SHORTCUT_COMBOS.homePanel, event);
}
