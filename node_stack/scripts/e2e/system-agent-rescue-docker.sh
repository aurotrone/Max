#!/usr/bin/env bash

if [[ ${OSTYPE:-} == darwin* && $BASH != /bin/bash ]] && ((BASH_VERSINFO[0] > 5 || (BASH_VERSINFO[0] == 5 && BASH_VERSINFO[1] >= 3))); then
  exec /bin/bash "$0" "$@"
fi


set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
source "$ROOT_DIR/scripts/lib/docker-e2e-image.sh"
IMAGE_NAME="$(docker_e2e_resolve_image "max-system-agent-rescue-e2e" MAX_SYSTEM_AGENT_RESCUE_E2E_IMAGE)"
CONTAINER_NAME="max-system-agent-rescue-e2e-$$"
RUN_LOG="$(mktemp -t max-system-agent-rescue-log.XXXXXX)"

trap 'docker_e2e_cleanup_container_run "$CONTAINER_NAME" "$RUN_LOG"' EXIT

docker_e2e_build_or_reuse "$IMAGE_NAME" system-agent-rescue
MAX_TEST_STATE_SCRIPT_B64="$(docker_e2e_test_state_shell_b64 system-agent-rescue empty)"

echo "Running in-container Max rescue smoke..."

set +e
docker_e2e_run_with_harness \
  --name "$CONTAINER_NAME" \
  -e "MAX_TEST_STATE_SCRIPT_B64=$MAX_TEST_STATE_SCRIPT_B64" \
  -e "MAX_GATEWAY_TOKEN=system-agent-rescue-token" \
  "$IMAGE_NAME" \
  bash -lc "set -euo pipefail
    source scripts/lib/max-e2e-instance.sh
    max_e2e_eval_test_state_from_b64 \"\${MAX_TEST_STATE_SCRIPT_B64:?missing MAX_TEST_STATE_SCRIPT_B64}\"
    tsx --experimental-test-module-mocks scripts/e2e/system-agent-rescue-docker-client.ts
  " >"$RUN_LOG" 2>&1
status=${PIPESTATUS[0]}
set -e

if [ "$status" -ne 0 ]; then
  echo "Docker Max rescue smoke failed"
  docker_e2e_print_log "$RUN_LOG"
  exit "$status"
fi

docker_e2e_print_log "$RUN_LOG"
echo "OK"
