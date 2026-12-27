#!/usr/bin/env bash

if [[ ${OSTYPE:-} == darwin* && $BASH != /bin/bash ]] && ((BASH_VERSINFO[0] > 5 || (BASH_VERSINFO[0] == 5 && BASH_VERSINFO[1] >= 3))); then
  exec /bin/bash "$0" "$@"
fi
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
source scripts/lib/max-e2e-instance.sh

cli="${1:?expected absolute packaged CLI path}"
QA_CRON_FIXTURE_DIR="$(mktemp -d "${TMPDIR:-/tmp}/qa-cron-child.XXXXXX")"
export QA_CRON_FIXTURE_DIR
export HOME="$QA_CRON_FIXTURE_DIR" MAX_HOME="$QA_CRON_FIXTURE_DIR"
export MAX_STATE_DIR="$HOME/state" MAX_CONFIG_PATH="$HOME/config.json"
export MAX_DISABLE_BONJOUR=1 MAX_SKIP_CHANNELS=1
gateway_pid=""
cleanup() {
  max_e2e_terminate_gateways "$gateway_pid"
  rm -rf "$QA_CRON_FIXTURE_DIR"
}
trap cleanup EXIT
MAX_GATEWAY_PORT="$(node -e 'const s=require("node:net").createServer().listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')"
export MAX_GATEWAY_PORT


umask 077
mkdir -p "$MAX_STATE_DIR" "$HOME/workspace"
node --input-type=module <<'NODE'
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
const { HOME, MAX_CONFIG_PATH, MAX_STATE_DIR, MAX_GATEWAY_PORT } = process.env;
const policy = { security: "full", ask: "off" };
writeFileSync(MAX_CONFIG_PATH, JSON.stringify({
  gateway: { mode: "local", port: Number(MAX_GATEWAY_PORT), auth: { mode: "token", token: randomUUID() }, controlUi: { enabled: false } },
  agents: { defaults: { workspace: HOME + "/workspace", skipBootstrap: true } },
  tools: { exec: { host: "gateway", ...policy } },
}));
writeFileSync(MAX_STATE_DIR + "/exec-approvals.json", JSON.stringify({ version: 1, defaults: policy }));
NODE

gateway_pid="$(max_e2e_start_gateway "$cli" "$MAX_GATEWAY_PORT" "$HOME/gateway.log")"
max_e2e_wait_gateway_ready "$gateway_pid" "$HOME/gateway.log" 360 "$MAX_GATEWAY_PORT"
node test/e2e/qa-lab/runtime/cron-script-child-outlives-job.mts --cli "$cli"
