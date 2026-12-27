import type { z } from "zod";
import type { MaxSchemaShape } from "./zod-schema.root-shape.js";

export type AuthConfig = NonNullable<z.input<typeof MaxSchemaShape.auth>>;
export type AuthProfileConfig = NonNullable<AuthConfig["profiles"]>[string];
