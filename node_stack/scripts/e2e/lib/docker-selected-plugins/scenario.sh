#!/usr/bin/env bash
set -euo pipefail

export HOME=/tmp/max-docker-selected-plugins
export MAX_STATE_DIR="$HOME/.max"
export MAX_CONFIG_PATH="$MAX_STATE_DIR/max.json"
export MAX_DISABLE_BUNDLED_SOURCE_OVERLAYS=1

mkdir -p "$MAX_STATE_DIR"
node --input-type=module <<'NODE'
import fs from "node:fs";

const entries = Object.fromEntries(
  ["clickclack", "slack", "msteams", "whatsapp"].map((id) => [id, { enabled: true }]),
);
fs.writeFileSync(
  process.env.MAX_CONFIG_PATH,
  `${JSON.stringify({ plugins: { entries } }, null, 2)}\n`,
  { mode: 0o600 },
);
NODE

for plugin_id in clickclack slack msteams whatsapp aurorouter; do
  node /app/max.mjs plugins inspect "$plugin_id" --runtime --json \
    >"/tmp/max-${plugin_id}-inspect.json"
done

node /max-e2e/assertions.mjs
