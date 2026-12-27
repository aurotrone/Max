export type WebKitHostMessages = {
  maxLink: { type: "open-link"; url: string; target: "external" };
  maxUpdate: { type: "start-update" };
  maxNav: { type: "nav-state"; collapsed: boolean; width: number };
  maxWindowDrag: { type: "window-drag" };
  maxGateways:
    | {
        type: "select" | "open-window" | "set-primary" | "reconnect";
        id: string;
      }
    | { type: "open-settings" };
  maxNotifications:
    | { type: "status" | "request-permission" | "send-test" }
    | {
        type: "background-session-completed";
        runId: string;
        path: string;
        search?: string;
      };
};

type WebKitMessageHandler<Message> = {
  postMessage(message: Message): void;
};

type WebKitHostWindow = Window & {
  webkit?: {
    messageHandlers?: {
      [Name in keyof WebKitHostMessages]?: WebKitMessageHandler<WebKitHostMessages[Name]>;
    } & {
      maxIdSignIn?: {
        postMessage(message: { authorizationUrl: string }): Promise<{
          state: string;
          code: string | null;
          error: string | null;
        }>;
      };
    };
  };
};

export function webKitHostWindow(): WebKitHostWindow | undefined {
  // SAFETY: WebKit owns this optional ambient bridge and the mapped contract narrows every handler.
  return typeof window === "undefined" ? undefined : (window as WebKitHostWindow);
}
