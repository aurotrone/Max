import type { z } from "zod";
import type { PluginAcceptedDeclaredSurface, PluginInstallRecord } from "./zod-schema.installs.js";
import type { MaxSchemaShape } from "./zod-schema.root-shape.js";
export type { PluginAcceptedDeclaredSurface, PluginInstallRecord };

type PluginsSchemaInput = NonNullable<z.input<typeof MaxSchemaShape.plugins>>;

export type PluginEntryConfig = NonNullable<PluginsSchemaInput["entries"]>[string];

export type PluginSlotsConfig = NonNullable<PluginsSchemaInput["slots"]>;

export type PluginsConfig = PluginsSchemaInput & {
  installs?: Record<string, PluginInstallRecord>;
};
