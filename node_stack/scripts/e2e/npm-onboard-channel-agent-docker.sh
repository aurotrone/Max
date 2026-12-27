#!/usr/bin/env bash

if [[ ${OSTYPE:-} == darwin* && $BASH != /bin/bash ]] && ((BASH_VERSINFO[0] > 5 || (BASH_VERSINFO[0] == 5 && BASH_VERSINFO[1] >= 3))); then
  exec /bin/bash "$0" "$@"
fi


set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
source "$ROOT_DIR/scripts/lib/docker-e2e-image.sh"
source "$ROOT_DIR/scripts/e2e/lib/prepublish-plugin-registry.sh"
source "$ROOT_DIR/scripts/lib/frozen-target-compat.sh"

TARGET_ROOT_DIR="$(cd "${MAX_DOCKER_E2E_REPO_ROOT:-$ROOT_DIR}" && pwd)"
ONBOARD_ASSERTIONS="$(max_resolve_frozen_target_file "$TARGET_ROOT_DIR" \
  scripts/e2e/lib/npm-onboard-channel-agent/assertions.mjs \
  "$ROOT_DIR/scripts/e2e/lib/npm-onboard-channel-agent/assertions.mjs")"
ONBOARD_IDENTITY_ASSERTIONS="$(max_resolve_frozen_target_file "$TARGET_ROOT_DIR" \
  scripts/e2e/lib/npm-onboard-channel-agent/execution-identity.mjs \
  "$ROOT_DIR/scripts/e2e/lib/npm-onboard-channel-agent/execution-identity.mjs")"


ONBOARD_MOCK_OPENAI_CONFIG="$(max_resolve_frozen_target_file "$TARGET_ROOT_DIR" \
  scripts/e2e/lib/fixtures/mock-openai-config.mjs \
  "$ROOT_DIR/scripts/e2e/lib/fixtures/mock-openai-config.mjs")"

IMAGE_NAME="$(docker_e2e_resolve_image "max-npm-onboard-channel-agent-e2e" MAX_NPM_ONBOARD_E2E_IMAGE)"
DOCKER_TARGET="${MAX_NPM_ONBOARD_DOCKER_TARGET:-bare}"
HOST_BUILD="${MAX_NPM_ONBOARD_HOST_BUILD:-1}"
PACKAGE_TGZ="${MAX_CURRENT_PACKAGE_TGZ:-}"
CHANNEL="${MAX_NPM_ONBOARD_CHANNEL:-telegram}"
USE_SOURCE_PLUGIN_PACKAGE="${MAX_NPM_ONBOARD_USE_SOURCE_PLUGIN_PACKAGE:-0}"
JSON_ARTIFACT_MAX_BYTES="$(
  docker_e2e_read_positive_int_env MAX_NPM_ONBOARD_JSON_ARTIFACT_MAX_BYTES 1048576
)"
STATUS_TEXT_MAX_BYTES="$(
  docker_e2e_read_positive_int_env MAX_NPM_ONBOARD_STATUS_TEXT_MAX_BYTES 1048576
)"
run_log=""

trap 'docker_e2e_cleanup_package_run "${PACKAGE_TGZ:-}" "${run_log:-}"' EXIT

case "$CHANNEL" in
telegram | discord | slack) ;;
*)
  echo "MAX_NPM_ONBOARD_CHANNEL must be telegram, discord, or slack, got: $CHANNEL" >&2
  exit 1
  ;;
esac

docker_e2e_build_or_reuse "$IMAGE_NAME" npm-onboard-channel-agent "$ROOT_DIR/scripts/e2e/Dockerfile" "$ROOT_DIR" "$DOCKER_TARGET"

if [ -z "$PACKAGE_TGZ" ] && [ "$HOST_BUILD" = "0" ] && [ -z "${MAX_CURRENT_PACKAGE_TGZ:-}" ]; then
  echo "MAX_NPM_ONBOARD_HOST_BUILD=0 requires MAX_CURRENT_PACKAGE_TGZ" >&2
  exit 1
fi
PACKAGE_TGZ="$(docker_e2e_prepare_package_tgz npm-onboard-channel-agent "$PACKAGE_TGZ")"

docker_e2e_package_mount_args "$PACKAGE_TGZ"
run_log="$(docker_e2e_run_log npm-onboard-channel-agent)"
if [ -n "${MAX_QA_ONBOARD_FINGERPRINT:-}" ]; then
  DOCKER_E2E_PACKAGE_ARGS+=(
    -v "$(docker_e2e_abs_path "$MAX_QA_ONBOARD_FINGERPRINT"):/tmp/onboard-steps.jsonl:rw"
    -e MAX_QA_ONBOARD_FINGERPRINT=/tmp/onboard-steps.jsonl
  )
fi
MAX_TEST_STATE_SCRIPT_B64="$(docker_e2e_test_state_shell_b64 npm-onboard-channel-agent empty)"

echo "Running npm tarball onboard/channel/agent Docker E2E ($CHANNEL)..."
if docker_e2e_run_with_harness \
  -e COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
  -e MAX_NPM_ONBOARD_CHANNEL="$CHANNEL" \
  -e MAX_NPM_ONBOARD_USE_SOURCE_PLUGIN_PACKAGE="$USE_SOURCE_PLUGIN_PACKAGE" \
  -e "MAX_NPM_ONBOARD_JSON_ARTIFACT_MAX_BYTES=$JSON_ARTIFACT_MAX_BYTES" \
  -e "MAX_NPM_ONBOARD_STATUS_TEXT_MAX_BYTES=$STATUS_TEXT_MAX_BYTES" \
  -e "MAX_TEST_STATE_SCRIPT_B64=$MAX_TEST_STATE_SCRIPT_B64" \
  -v "$ONBOARD_ASSERTIONS:/app/scripts/e2e/lib/npm-onboard-channel-agent/assertions.mjs:ro" \
  -v "$ONBOARD_IDENTITY_ASSERTIONS:/app/scripts/e2e/lib/npm-onboard-channel-agent/execution-identity.mjs:ro" \
  -v "$ONBOARD_MOCK_OPENAI_CONFIG:/app/scripts/e2e/lib/fixtures/mock-openai-config.mjs:ro" \
  "${DOCKER_E2E_PACKAGE_ARGS[@]}" \
  -i "$IMAGE_NAME" bash -s >"$run_log" 2>&1 <<'EOF'; then
set -Eeuo pipefail

source scripts/lib/max-e2e-instance.sh
source scripts/e2e/lib/prepublish-plugin-registry.sh
max_e2e_eval_test_state_from_b64 "${MAX_TEST_STATE_SCRIPT_B64:?missing MAX_TEST_STATE_SCRIPT_B64}"
export MAX_TEST_STATE_HOME
identity_assertions=scripts/e2e/lib/npm-onboard-channel-agent/execution-identity.mjs
node "$identity_assertions" clean-home
export NPM_CONFIG_PREFIX="$HOME/.npm-global"
export PATH="$NPM_CONFIG_PREFIX/bin:$PATH"
export OPENAI_API_KEY="sk-max-npm-onboard-e2e"
export MAX_GATEWAY_TOKEN="npm-onboard-channel-agent-token"

CHANNEL="${MAX_NPM_ONBOARD_CHANNEL:?missing MAX_NPM_ONBOARD_CHANNEL}"
PORT="18789"
MOCK_PORT="0"
SUCCESS_MARKER="MAX_AGENT_E2E_OK_ASSISTANT"
scenario_tmp="$(mktemp -d "${TMPDIR:-/tmp}/max-npm-onboard-channel-agent.XXXXXX")"
MOCK_REQUEST_LOG="$scenario_tmp/mock-openai-requests.jsonl"
export SUCCESS_MARKER MOCK_REQUEST_LOG
mock_pid=""
plugin_registry_pid=""
gateway_pid=""

case "$CHANNEL" in
  telegram)
    CHANNEL_TOKEN="123456:max-npm-onboard-token"
    DEP_SENTINEL="grammy"
    CHANNEL_ADD_ARGS=(--token "$CHANNEL_TOKEN")
    CHANNEL_CONFIG_TOKENS=("$CHANNEL_TOKEN")
    ;;
  discord)
    CHANNEL_TOKEN="max-npm-onboard-discord-token"
    DEP_SENTINEL="discord-api-types"
    CHANNEL_ADD_ARGS=(--token "$CHANNEL_TOKEN")
    CHANNEL_CONFIG_TOKENS=("$CHANNEL_TOKEN")
    ;;
  slack)
    SLACK_BOT_TOKEN="xoxb-max-npm-onboard-slack-token"
    SLACK_APP_TOKEN="xapp-max-npm-onboard-slack-token"
    DEP_SENTINEL="@slack/bolt"
    CHANNEL_ADD_ARGS=(--bot-token "$SLACK_BOT_TOKEN" --app-token "$SLACK_APP_TOKEN")
    CHANNEL_CONFIG_TOKENS=("$SLACK_BOT_TOKEN" "$SLACK_APP_TOKEN")
    ;;
  *)
    echo "unsupported channel: $CHANNEL" >&2
    exit 1
    ;;
esac

cleanup() {
  max_e2e_stop_process "${gateway_pid:-}"
  max_e2e_stop_process "${mock_pid:-}"
  max_e2e_stop_process "${plugin_registry_pid:-}"
  rm -rf "$scenario_tmp"
}
trap cleanup EXIT

dump_debug_logs() {
  local status="$1"
  echo "npm onboard/channel/agent scenario failed with exit code $status" >&2
  max_e2e_dump_logs \
    /tmp/max-install.log \
    /tmp/max-codex-plugin-install.log \
    /tmp/max-channel-plugin-install.log \
    /tmp/max-onboard.json \
    /tmp/max-channels-status.json \
    /tmp/max-channels-status.err \
    /tmp/max-status.txt \
    /tmp/max-status.err \
    /tmp/max-doctor.log \
    /tmp/max-agent.combined \
    /tmp/max-agent.err \
    /tmp/max-agent.json \
    /tmp/max-mock-openai.log \
    "$scenario_tmp/gateway-before.log" \
    "$scenario_tmp/gateway-after.log" \
    "$MOCK_REQUEST_LOG" \
    "$MAX_HOME/.max/Max.json" \
    "$MAX_HOME/.max/agents/main/agent/auth-profiles.json"
}
max_e2e_enable_failure_diagnostics

required_plugins='["@max/codex"]'
if [ "${MAX_NPM_ONBOARD_USE_SOURCE_PLUGIN_PACKAGE:-0}" = "1" ] && [ "$CHANNEL" != "telegram" ]; then
  if [ -z "${MAX_PREPUBLISH_PLUGIN_REGISTRY_DIR:-}" ]; then
    echo "source channel fixture requires MAX_PREPUBLISH_PLUGIN_REGISTRY_DIR with the matching candidate companion" >&2
    exit 1
  fi
  required_plugins="[\"@max/codex\",\"@max/$CHANNEL\"]"
fi
if [ -n "${MAX_PREPUBLISH_PLUGIN_REGISTRY_DIR:-}" ]; then
  max_prepublish_plugin_registry_start_mounted \
    /tmp/max-npm-onboard-plugin-registry plugin_registry_pid "$required_plugins"
fi

max_e2e_install_package /tmp/max-install.log

command -v max >/dev/null
max_e2e_enable_max_cli_timeout
package_root="$(max_e2e_package_root)"
if [ -d "$package_root/dist/extensions/$CHANNEL" ]; then
  CHANNEL_PACKAGE_MODE="bundled"
else
  CHANNEL_PACKAGE_MODE="external"
  echo "$CHANNEL is not packaged with core Max; its plugin must be installed before channel configuration."
fi

# Older packages own their automatic setup; consent support, not a version,
# establishes whether this fixture must explicitly preinstall required plugins.
plugin_install_help="$(max plugins install --help)"
fixture_consent="$(printf '%s' "$plugin_install_help" | node scripts/e2e/lib/package-compat.mjs fixture-consent)"
if [ -n "$fixture_consent" ]; then
  codex_install_args=(codex)
  if [ -n "${MAX_PREPUBLISH_PLUGIN_REGISTRY_DIR:-}" ]; then
    candidate_version="${MAX_PREPUBLISH_PLUGIN_REGISTRY_CANDIDATE_VERSION:?missing candidate version}"
    codex_install_args=("npm:@max/codex@$candidate_version" --pin)
  fi
  # Published packages use the official catalog's source selection;
  # mounted candidates use only the exact companion verified above.
  max_e2e_fixture_plugin_command max -- plugins install "${codex_install_args[@]}" \
    >/tmp/max-codex-plugin-install.log 2>&1
fi

mock_pid="$(max_e2e_start_mock_openai "$MOCK_PORT" /tmp/max-mock-openai.log)"
MOCK_PORT="$(max_e2e_wait_mock_openai "$MOCK_PORT" 80 400 "" "$mock_pid" /tmp/max-mock-openai.log)"

echo "Running non-interactive onboarding..."
onboard_args=(onboard --non-interactive --accept-risk \
  --mode local \
  --auth-choice openai-api-key \
  --secret-input-mode ref \
  --gateway-port "$PORT" \
  --gateway-bind loopback \
  --skip-daemon \
  --skip-ui \
  --skip-skills \
  --skip-health \
  --json)
if [ -n "${MAX_QA_ONBOARD_FINGERPRINT:-}" ]; then
  source scripts/e2e/lib/npm-onboard-channel-agent/memory-fingerprint.sh
  record_onboard_memory
  exit 0
fi
max "${onboard_args[@]}" >/tmp/max-onboard.json

node scripts/e2e/lib/npm-onboard-channel-agent/assertions.mjs assert-onboard-state "$HOME"

max_e2e_assert_dep_absent "$DEP_SENTINEL" "$HOME/.max"

if [ "$CHANNEL_PACKAGE_MODE" = "external" ] && [ -n "$fixture_consent" ]; then
  channel_install_args=("$CHANNEL")
  if [ "${MAX_NPM_ONBOARD_USE_SOURCE_PLUGIN_PACKAGE:-0}" = "1" ] && [ "$CHANNEL" != "telegram" ]; then
    # The verified registry preserves candidate bytes through the official npm
    # installer; a local archive would not establish official plugin provenance.
    channel_install_args=("npm:@max/$CHANNEL@$candidate_version" --pin)
  fi
  max_e2e_fixture_plugin_command max -- plugins install "${channel_install_args[@]}" \
    >/tmp/max-channel-plugin-install.log 2>&1
fi

echo "Configuring $CHANNEL..."
max_e2e_run_logged channel-add "$MAX_E2E_CLI_BIN" channels add --channel "$CHANNEL" "${CHANNEL_ADD_ARGS[@]}"
node scripts/e2e/lib/npm-onboard-channel-agent/assertions.mjs assert-channel-config "$CHANNEL" "${CHANNEL_CONFIG_TOKENS[@]}"

echo "Checking status surfaces for $CHANNEL..."
max channels status --json >/tmp/max-channels-status.json 2>/tmp/max-channels-status.err
max status >/tmp/max-status.txt 2>/tmp/max-status.err
node scripts/e2e/lib/npm-onboard-channel-agent/assertions.mjs assert-status-surfaces "$CHANNEL" /tmp/max-channels-status.json /tmp/max-status.txt

echo "Running doctor after channel activation..."
max doctor --repair --non-interactive >/tmp/max-doctor.log 2>&1
if [ "$CHANNEL_PACKAGE_MODE" = "external" ]; then
  max_e2e_assert_dep_present "$DEP_SENTINEL" "$HOME/.max"
else
  max_e2e_assert_dep_absent "$DEP_SENTINEL" "$HOME/.max"
fi

node scripts/e2e/lib/npm-onboard-channel-agent/assertions.mjs configure-mock-model "$MOCK_PORT"
node scripts/e2e/lib/npm-onboard-channel-agent/assertions.mjs assert-mock-model-config "$MOCK_PORT"
node "$identity_assertions" empty
max config set logging.audit.enabled true
max config set logging.audit.executionIdentity true

echo "Running local agent turn against mocked OpenAI..."
if max agent --local \
  --agent main \
  --session-id npm-onboard-channel-agent \
  --message "Return the success marker from the test server." \
  --thinking off \
  --json >/tmp/max-agent.combined 2>&1; then
  agent_status=0
else
  agent_status=$?
fi
if [ "$agent_status" -ne 0 ]; then
  dump_debug_logs "$agent_status"
  exit "$agent_status"
fi

node scripts/e2e/lib/npm-onboard-channel-agent/assertions.mjs assert-agent-turn "$SUCCESS_MARKER" "$MOCK_REQUEST_LOG"
run_id="$(node "$identity_assertions" run-id)"

# The local CLI flushes its audit writer before exiting. Inspect once after that
# boundary; polling a read-only inspector would hide lost admission writes.
entry="$(max_e2e_package_entrypoint "$package_root")"
export MAX_SKIP_CHANNELS=1 MAX_SKIP_GMAIL_WATCHER=1 MAX_SKIP_CANVAS_HOST=1
gateway_pid="$(max_e2e_start_gateway "$entry" "$PORT" "$scenario_tmp/gateway-before.log")"
max_e2e_wait_gateway_ready "$gateway_pid" "$scenario_tmp/gateway-before.log" 300 "$PORT"
max audit --run "$run_id" --explain --json >"$scenario_tmp/identity-before.json"
execution_id="$(node "$identity_assertions" verify "$scenario_tmp/identity-before.json")"
max_e2e_stop_process "$gateway_pid"
gateway_pid=""
gateway_pid="$(max_e2e_start_gateway "$entry" "$PORT" "$scenario_tmp/gateway-after.log")"
max_e2e_wait_gateway_ready "$gateway_pid" "$scenario_tmp/gateway-after.log" 300 "$PORT"
max audit --execution "$execution_id" --explain --json >"$scenario_tmp/identity-after.json"
node "$identity_assertions" verify "$scenario_tmp/identity-after.json" "$scenario_tmp/identity-before.json" >/dev/null
echo "Installed CLI execution identity survived Gateway restart with private fixture data omitted."

echo "npm tarball onboard/channel/agent Docker E2E passed for $CHANNEL"
EOF
  echo "npm tarball onboard/channel/agent Docker E2E passed ($CHANNEL)"
else
  status=$?
  docker_e2e_print_log "$run_log"
  exit "$status"
fi
