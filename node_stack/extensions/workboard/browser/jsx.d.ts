import "@solidjs/web";

declare module "@solidjs/web" {
  namespace JSX {
    interface IntrinsicElements {
      "max-modal-actions": HTMLAttributes<HTMLElement>;
      "workboard-inline-text": HTMLAttributes<HTMLElement>;
      "max-workboard-session-status": HTMLAttributes<HTMLElement>;
    }
  }
}
