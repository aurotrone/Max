#!/usr/bin/env bash
set -euo pipefail

source scripts/lib/max-e2e-instance.sh
source scripts/e2e/lib/prepublish-plugin-registry.sh
max_e2e_eval_test_state_from_b64 "${MAX_TEST_STATE_SCRIPT_B64:?missing MAX_TEST_STATE_SCRIPT_B64}"
export MAX_SKIP_CHANNELS=1
export MAX_SKIP_GMAIL_WATCHER=1
export MAX_SKIP_CRON=1
export MAX_SKIP_CANVAS_HOST=1
export MAX_SKIP_BROWSER_CONTROL_SERVER=1
export MAX_SKIP_ACPX_RUNTIME=1
export MAX_SKIP_ACPX_RUNTIME_PROBE=1
export MAX_AGENT_HARNESS_FALLBACK=none
export MAX_CODEX_MEDIA_PATH_APP_SERVER_LOG="/tmp/max-codex-media-path-app-server.jsonl"

PORT="${PORT:?missing PORT}"
TOKEN="${MAX_GATEWAY_TOKEN:?missing MAX_GATEWAY_TOKEN}"
PLUGIN_SPEC="${MAX_CODEX_MEDIA_PATH_PLUGIN_SPEC:-npm:@max/codex}"
if [[ -z "${MAX_CODEX_MEDIA_PATH_PLUGIN_SPEC:-}" && -n "${MAX_PREPUBLISH_PLUGIN_REGISTRY_DIR:-}" ]]; then
  PLUGIN_SPEC="npm:@max/codex@${MAX_PREPUBLISH_PLUGIN_REGISTRY_CANDIDATE_VERSION:?missing candidate version}"
fi
GATEWAY_LOG="/tmp/max-codex-media-path-gateway.log"
CLIENT_LOG="/tmp/max-codex-media-path-client.log"
PLUGIN_INSTALL_LOG="/tmp/max-codex-media-path-plugin-install.log"
PLUGIN_INSPECT_LOG="/tmp/max-codex-media-path-plugin-inspect.json"
gateway_pid=""
plugin_registry_pid=""

cleanup() {
  max_e2e_stop_process "$gateway_pid"
  max_e2e_stop_process "$plugin_registry_pid"
}
trap cleanup EXIT

dump_debug_logs() {
  local status="$1"
  echo "Codex media-path Docker E2E failed with exit code $status" >&2
  max_e2e_dump_logs "$PLUGIN_INSTALL_LOG" "$PLUGIN_INSPECT_LOG" "$GATEWAY_LOG" "$CLIENT_LOG" "$MAX_CODEX_MEDIA_PATH_APP_SERVER_LOG"
}
max_e2e_enable_failure_diagnostics

entry="$(max_e2e_resolve_entrypoint)"
mkdir -p "$MAX_STATE_DIR" "$MAX_TEST_WORKSPACE_DIR"
rm -f "$MAX_CODEX_MEDIA_PATH_APP_SERVER_LOG"

max_e2e_enable_max_cli_timeout
max_prepublish_plugin_registry_start_mounted \
  /tmp/max-codex-media-path-registry plugin_registry_pid '["@max/codex"]'

echo "Installing Codex plugin: $PLUGIN_SPEC"
max_e2e_fixture_plugin_command max -- plugins install "$PLUGIN_SPEC" --force >"$PLUGIN_INSTALL_LOG" 2>&1
max plugins inspect codex --runtime --json >"$PLUGIN_INSPECT_LOG"

node scripts/e2e/lib/codex-media-path/write-config.mjs

gateway_pid="$(max_e2e_start_gateway "$entry" "$PORT" "$GATEWAY_LOG")"
max_e2e_wait_gateway_ready "$gateway_pid" "$GATEWAY_LOG" 480 "$PORT"

PORT="$PORT" MAX_GATEWAY_TOKEN="$TOKEN" \
  tsx scripts/e2e/lib/codex-media-path/client.mjs >"$CLIENT_LOG" 2>&1

max_e2e_print_log "$CLIENT_LOG"
echo "Codex media-path Docker E2E passed"
