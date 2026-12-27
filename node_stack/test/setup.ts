import { fileURLToPath } from "node:url";
import { sha256File } from "@max/fs-safe/durability";
import { isSupported as isProcessIdentitySupported } from "@max/proc-safe/identity";
import { installSharedTestSetup } from "./setup.shared.js";

await installSharedTestSetup();
await sha256File(fileURLToPath(import.meta.url));
isProcessIdentitySupported();
