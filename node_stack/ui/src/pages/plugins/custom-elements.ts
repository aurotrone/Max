import "@solidjs/web";

declare module "@solidjs/web" {
  namespace JSX {
    interface IntrinsicElements {
      "max-plugin-manager": HTMLAttributes<HTMLElement>;
      "max-plugin-catalog-skeleton": HTMLAttributes<HTMLElement>;
      "max-plugin-settings-editor": HTMLAttributes<HTMLElement>;
      "max-plugin-credential-editor": HTMLAttributes<HTMLElement>;
    }
  }
}
