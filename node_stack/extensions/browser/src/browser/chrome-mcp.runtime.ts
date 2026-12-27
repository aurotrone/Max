import { createLazyRuntimeModule } from "max/plugin-sdk/lazy-runtime";

export const getChromeMcpModule = createLazyRuntimeModule(() => import("./chrome-mcp.js"));
