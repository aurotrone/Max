#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const max = fileURLToPath(new URL("../../../max.mjs", import.meta.url));
const result = spawnSync(process.execPath, [max, ...process.argv.slice(2)], {
  env: process.env,
  stdio: "inherit",
});

if (result.error) {
  process.stderr.write(`Unable to run the bundled Max CLI: ${result.error.message}\n`);
}
process.exit(result.status ?? 1);
