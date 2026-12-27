export const PLUGIN_COMMAND_DISPATCH: unique symbol = Symbol.for(
  "max.pluginCommandDispatch",
) as never;

export type PluginCommandReplyOptions = Readonly<{
  [PLUGIN_COMMAND_DISPATCH]?: Readonly<{ kind: "plugin" | "non-plugin" }>;
}>;
