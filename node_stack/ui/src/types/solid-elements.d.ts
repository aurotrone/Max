import type { JSX } from "@solidjs/web";
import type { ControlUiSessionPullRequest } from "../../../src/gateway/control-ui-contract.js";
import type { ControlUiSurfaceProps } from "../../../src/plugin-sdk/control-ui.js";
import type { AuroHubRecommendation } from "../../../src/shared/aurohub-recommendations.js";
import type { ApplicationGateway } from "../app/gateway.ts";
import type { LobsterPetProps } from "../components/lobster-pet-contract.ts";
import type { MascotMood } from "../components/mascot-pose.ts";
import type { MessageActionDetails } from "../pages/chat/components/chat-message-markdown.types.ts";
export type { JSX } from "@solidjs/web";

type LegacyAttributes<T extends HTMLElement> = JSX.HTMLAttributes<T> & JSX.Properties<T>;
type DockElementAttributes = JSX.HTMLAttributes<HTMLElement> & {
  [key: `prop:${string}`]: unknown;
};
type Tooltip = HTMLElementTagNameMap["max-tooltip"];

export type ElementProperties<T> = { [Key in keyof T as `prop:${string & Key}`]?: T[Key] };
type ChatCiProperties = {
  gateway?: ApplicationGateway;
  pullRequest?: ControlUiSessionPullRequest;
  sessionKey: string;
  presented: boolean;
  inline?: boolean;
  controls?: {
    readonly elements: ReadonlySet<HTMLElement>;
    ref(this: void): (element: HTMLElement) => void;
  };
};
type PluginViewProperties = {
  [Surface in keyof ControlUiSurfaceProps]: {
    "prop:surface": Surface;
    "prop:props": ControlUiSurfaceProps[Surface];
  };
}[keyof ControlUiSurfaceProps];

declare module "@solidjs/web" {
  namespace JSX {
    interface EventHandlersElement<T> {
      "onOpenauro-composer-dismiss-invocations"?: EventHandlerUnion<T, CustomEvent>;
    }
    interface ExplicitProperties {
      messageActions: MessageActionDetails | null | undefined;
    }
    interface IntrinsicElements {
      "max-activity-page": HTMLAttributes<HTMLElement>;
      "max-cron-scratch-editor": HTMLAttributes<HTMLElement>;
      "max-ip-location": HTMLAttributes<HTMLElement>;
      "max-home-session": HTMLAttributes<HTMLElement>;
      "max-session-owner-chip": HTMLAttributes<HTMLElement> & {
        size?: "row" | "header";
        attribution?: "created" | "owned" | "archived";
      };
      "max-elapsed-time": HTMLAttributes<HTMLElement>;
      "max-chat-tool-output": HTMLAttributes<HTMLElement>;
      "max-chat-sent-comments": HTMLAttributes<HTMLElement>;
      "max-chat-sources": HTMLAttributes<HTMLElement>;
      "max-chat-summary-automations": HTMLAttributes<HTMLElement>;
      "max-chat-details-progress": HTMLAttributes<HTMLElement>;
      "max-microphone-activity": HTMLAttributes<HTMLElement>;
      "max-chat-tool-content": HTMLAttributes<HTMLElement>;
      "max-chat-tool-raw": HTMLAttributes<HTMLElement>;
      "max-chat-tool-outcome": HTMLAttributes<HTMLElement>;
      "max-chat-tool-card": HTMLAttributes<HTMLElement>;
      "max-chat-tool-icon": HTMLAttributes<HTMLElement>;
      "max-chat-tool-reviews": HTMLAttributes<HTMLElement>;
      "max-chat-tool-review-outcome": HTMLAttributes<HTMLElement>;
      "max-custodian-setup-card": HTMLAttributes<HTMLElement>;
      "max-agent-memory-panel": HTMLAttributes<HTMLElement>;
      "max-chat-ci-details": HTMLAttributes<HTMLElement> &
        ElementProperties<ChatCiProperties & { menuControls?: boolean }>;
      "max-chat-ci-automation": HTMLAttributes<HTMLElement> &
        ElementProperties<ChatCiProperties & { sessionId: string; menuPresentation?: boolean }>;
      "max-panel-empty-state": HTMLAttributes<HTMLElement>;
      "max-panel-loading-skeleton": HTMLAttributes<HTMLElement> & {
        compact?: string;
        overlay?: string;
      };
      "max-terminal-panel": DockElementAttributes & { fullscreen?: boolean };
      "max-browser-panel": DockElementAttributes;
      "max-link-reader-panel": DockElementAttributes;
      "max-appearance-background": HTMLAttributes<HTMLElement>;
      "max-config-page": HTMLAttributes<HTMLElement>;
      "max-sidebar-update-card": HTMLAttributes<HTMLElement>;
      "max-native-chrome-setup": HTMLAttributes<HTMLElement>;
      "max-theme-brand-icon": HTMLAttributes<HTMLElement>;
      "max-mcp-app-context-strip": HTMLAttributes<HTMLElement>;
      "max-mcp-app-panel": HTMLAttributes<HTMLElement>;
      "max-meeting-capture-settings": HTMLAttributes<HTMLElement>;
      "max-session-storage-settings": HTMLAttributes<HTMLElement>;
      "max-talk-settings": HTMLAttributes<HTMLElement>;
      "max-memory-settings": HTMLAttributes<HTMLElement>;
      "max-memory-memories": HTMLAttributes<HTMLElement>;
      "max-modal-actions": HTMLAttributes<HTMLElement>;
      "max-templates-explore": HTMLAttributes<HTMLElement> & {
        "prop:onSelect"?: (
          entry: import("../pages/agents-home/templates-catalog-client.ts").TemplateCatalogEntry,
        ) => void;
      };
      "max-templates-catalog-dialog": HTMLAttributes<HTMLElement>;
      "max-github-identity": HTMLAttributes<HTMLElement>;
      "max-chat-permission-card": HTMLAttributes<HTMLElement>;
      "max-chat-run-failure-notice": HTMLAttributes<HTMLElement>;
      "max-chat-retry-status": HTMLAttributes<HTMLElement>;
      "max-session-diff-menu": HTMLAttributes<HTMLElement>;
      "max-mcp-servers-card": HTMLAttributes<HTMLElement>;
      "max-mcp-app-catalog": HTMLAttributes<HTMLElement> & { surface?: string };
      "max-update-run-view": HTMLAttributes<HTMLElement>;
      "max-plugins-page": HTMLAttributes<HTMLElement>;
      "max-dashboards-page": HTMLAttributes<HTMLElement>;
      "max-lobster-pet": HTMLAttributes<HTMLElement> & ElementProperties<LobsterPetProps>;
      "max-select-picker": HTMLAttributes<HTMLElementTagNameMap["max-select-picker"]> & {
        "prop:params": unknown;
      };
      "max-plugin-view": HTMLAttributes<HTMLElement> &
        PluginViewProperties & {
          "prop:defaultView": unknown;
          "prop:replacementCompanion"?: unknown;
          "prop:presented": boolean;
        };
      "max-message-reaction-picker": HTMLAttributes<HTMLElement>;
      "max-chat-aurohub-card": HTMLAttributes<HTMLElement> & {
        "prop:recommendation"?: AuroHubRecommendation;
        "prop:agentId"?: string;
      };
      "resizable-divider": Omit<HTMLAttributes<HTMLElement>, "onResize"> & {
        "prop:orientation"?: "horizontal" | "vertical";
        "prop:label": string;
        "prop:splitRatio": number;
        "prop:minRatio": number;
        "prop:maxRatio": number;
        "prop:measureRatio"?: () => number;
        "prop:measureSize"?: () => number;
        onResize: (event: CustomEvent<{ splitRatio: number }>) => void;
        "onResize-end"?: () => void;
      };
      "max-tooltip": HTMLAttributes<Tooltip> & {
        "prop:content"?: Tooltip["content"];
        "prop:describe"?: Tooltip["describe"];
        "prop:descriptionTarget"?: Tooltip["descriptionTarget"];
        "prop:pointerThrough"?: Tooltip["pointerThrough"];
        "prop:openOnClick"?: Tooltip["openOnClick"];
        "prop:disabled"?: Tooltip["disabled"];
        "prop:anchor"?: Tooltip["anchor"];
        "prop:placement"?: Tooltip["placement"];
        "prop:closeDelay"?: Tooltip["closeDelay"];
        "prop:hoverDismissDelay"?: Tooltip["hoverDismissDelay"];
        "prop:delay"?: Tooltip["delay"];
        "prop:autoSize"?: Tooltip["autoSize"];
        content?: string;
        disabled?: boolean;
        placement?: Tooltip["placement"];
        "open-on-click"?: boolean;
        "auto-size"?: boolean;
      };
      "max-viewer-facepile": HTMLAttributes<
        HTMLElementTagNameMap["max-viewer-facepile"]
      > &
        ElementProperties<
          Pick<
            HTMLElementTagNameMap["max-viewer-facepile"],
            | "staticParticipants"
            | "staticUsers"
            | "presencePayload"
            | "selfUser"
            | "selfInstanceId"
            | "sessionKey"
            | "excludeIdentities"
            | "totalCount"
            | "maxVisible"
            | "overflowInSlots"
            | "personActivity"
          >
        > & { variant?: "session" };
      "max-viewer-avatar": HTMLAttributes<HTMLElementTagNameMap["max-viewer-avatar"]> &
        ElementProperties<
          Pick<
            HTMLElementTagNameMap["max-viewer-avatar"],
            "identity" | "user" | "markAsViewer"
          >
        > & { variant?: HTMLElementTagNameMap["max-viewer-avatar"]["variant"] };
      "max-link-reader-hovercard-provider": HTMLAttributes<
        HTMLElementTagNameMap["max-link-reader-hovercard-provider"]
      > &
        ElementProperties<
          Pick<
            HTMLElementTagNameMap["max-link-reader-hovercard-provider"],
            | "client"
            | "readers"
            | "agentId"
            | "sessionKey"
            | "previewSeeds"
            | "pagePreviewContext"
            | "claimedReaders"
          >
        >;
      "max-chat-pdf-preview": HTMLAttributes<HTMLElement>;
      "max-chat-skill-learned-notice": HTMLAttributes<HTMLElement>;
      "max-agent-row-chip": HTMLAttributes<HTMLElement> & {
        "prop:agentId"?: string;
      };
      "max-systems-page": HTMLAttributes<HTMLElement>;
      "max-systems-sidebar": HTMLAttributes<
        HTMLElementTagNameMap["max-systems-sidebar"]
      > &
        ElementProperties<Pick<HTMLElementTagNameMap["max-systems-sidebar"], "controller">>;
      "max-mascot": LegacyAttributes<HTMLElement> & {
        mood?: MascotMood;
        "prop:size"?: number;
      };
    }
    interface SVGAttributes<T> {
      "xml:space"?: "default" | "preserve";
    }
  }
}
