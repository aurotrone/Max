#!/usr/bin/env bash

if [[ ${OSTYPE:-} == darwin* && $BASH != /bin/bash ]] && ((BASH_VERSINFO[0] > 5 || (BASH_VERSINFO[0] == 5 && BASH_VERSINFO[1] >= 3))); then
  exec /bin/bash "$0" "$@"
fi

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SOURCE_ROOT="${MAX_DOCKER_E2E_REPO_ROOT:-$ROOT_DIR}"
source "$ROOT_DIR/scripts/lib/docker-e2e-image.sh"

IMAGE_NAME="$(docker_e2e_resolve_image "max-cli-installer-distribution:local")"
PACKAGE_TGZ="$(
  docker_e2e_prepare_package_tgz cli-installer-distribution "${MAX_CURRENT_PACKAGE_TGZ:-}"
)"
docker_e2e_package_mount_args "$PACKAGE_TGZ"
HOSTED_PROOF_CONTAINER="max-hosted-installer-proof-$$"
SOURCE_PROOF_CONTAINER="max-source-installer-proof-$$"
SOURCE_BUNDLE="$(mktemp "${TMPDIR:-/tmp}/max-source.XXXXXX.bundle")"
SOURCE_PROOF_SCRIPT="$(mktemp "${TMPDIR:-/tmp}/max-source-proof.XXXXXX.sh")"
SOURCE_SHA="$(git -C "$SOURCE_ROOT" rev-parse HEAD)"
SOURCE_MEMORY="${MAX_CLI_INSTALLER_SOURCE_MEMORY:-16g}"
INSTALLERS_DIR=""

cleanup() {
  docker_e2e_docker_cmd rm -f \
    "$HOSTED_PROOF_CONTAINER" \
    "$SOURCE_PROOF_CONTAINER" >/dev/null 2>&1 || true
  docker_e2e_cleanup_package_tgz "$PACKAGE_TGZ"
  rm -f "$SOURCE_BUNDLE" "$SOURCE_PROOF_SCRIPT"
  [[ -z "$INSTALLERS_DIR" ]] || rm -rf "$INSTALLERS_DIR"
}
trap cleanup EXIT

git -C "$SOURCE_ROOT" bundle create "$SOURCE_BUNDLE" HEAD
cat >"$SOURCE_PROOF_SCRIPT" <<'SOURCE_PROOF'
#!/usr/bin/env bash
set -euo pipefail

test -r "$0"
test -x "$0"
command -v curl >/dev/null
git clone -q /tmp/max-source.bundle /tmp/max-source
git -C /tmp/max-source checkout -q --detach "$MAX_SOURCE_SHA"
bash /tmp/max-source/scripts/install-cli.sh \
  --install-method git \
  --git-dir /tmp/max-source \
  --version "$MAX_SOURCE_SHA" \
  --no-git-update \
  --prefix /tmp/max-prefix \
  --node-version 24.24.0 \
  --no-onboard

prefix_node=/tmp/max-prefix/tools/node/bin/node
prefix_cli=/tmp/max-prefix/bin/max
test -x "$prefix_node"
test -x "$prefix_cli"
printf -v expected_command 'exec %q %q "$@"' "$prefix_node" /tmp/max-source/dist/entry.js
grep -Fxq "$expected_command" "$prefix_cli"
export PATH="/tmp/max-prefix/bin:$PATH"
test "$(command -v max)" = "$prefix_cli"
test "$(git -C /tmp/max-source rev-parse HEAD)" = "$MAX_SOURCE_SHA"
max_version="$(max --version)"
max --help >/tmp/max-help
test -s /tmp/max-help
status_json="$(max update status --json)"
STATUS_JSON="$status_json" node -e "
  const status = JSON.parse(process.env.STATUS_JSON);
  if (status.update?.installKind !== \"git\") {
    throw new Error(\`expected git install kind, got \${status.update?.installKind}\`);
  }
"
printf "prefixNode=%s@%s\n" "$prefix_node" "$("$prefix_node" --version)"
printf "prefixMax=%s@%s\n" "$prefix_cli" "$max_version"
printf "sourceHead=%s installKind=git\n" "$MAX_SOURCE_SHA"
printf "sourceOnboard=disabled\n"
touch /tmp/max-proof-ready
exec sleep infinity
SOURCE_PROOF
chmod 0555 "$SOURCE_PROOF_SCRIPT"

docker_e2e_build_or_reuse \
  "$IMAGE_NAME" \
  cli-installer-distribution \
  "$ROOT_DIR/scripts/e2e/Dockerfile" \
  "$ROOT_DIR" \
  bare

INSTALLERS_DIR="$(mktemp -d "${TMPDIR:-/tmp}/max-installers.XXXXXX")"
node "$ROOT_DIR/scripts/build-installers.mjs" "$INSTALLERS_DIR" "$SOURCE_ROOT"
echo "==> Hosted install.sh exact-candidate proof"
docker_e2e_docker_run_cmd run -d \
  --name "$HOSTED_PROOF_CONTAINER" \
  -e HOME=/tmp/max-hosted-home \
  -e MAX_NO_ONBOARD=1 \
  -e MAX_NO_PROMPT=1 \
  "${DOCKER_E2E_PACKAGE_ARGS[@]}" \
  -v "$INSTALLERS_DIR/install.sh:/tmp/install.sh:ro" \
  "$IMAGE_NAME" \
  bash -lc '
    set -euo pipefail
    mkdir -p "$HOME"
    bash /tmp/install.sh \
      --install-method npm \
      --version file:/tmp/max-current.tgz \
      --no-onboard \
      --no-prompt
    source "$HOME/.bashrc"
    hash -r
    max_path="$(command -v max)"
    test -n "$max_path"
    node_path="$(command -v node)"
    node_version="$(node --version)"
    max_version="$(max --version)"
    max --help >/tmp/max-help
    test -s /tmp/max-help
    printf "hostedNode=%s@%s\n" "$node_path" "$node_version"
    printf "hostedMax=%s@%s\n" "$max_path" "$max_version"
    printf "hostedOnboard=disabled\n"
    touch /tmp/max-proof-ready
    exec sleep infinity
  ' >/dev/null


echo "==> install-cli.sh dedicated-prefix source-checkout proof"
docker_e2e_docker_run_cmd run -d \
  --name "$SOURCE_PROOF_CONTAINER" \
  --memory "$SOURCE_MEMORY" \
  -e HOME=/tmp/max-source-home \
  -e MAX_NO_ONBOARD=1 \
  -e MAX_NO_PROMPT=1 \
  -e COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
  -e "MAX_SOURCE_SHA=$SOURCE_SHA" \
  --user root \
  -v "$SOURCE_BUNDLE:/tmp/max-source.bundle:ro" \
  -v "$SOURCE_PROOF_SCRIPT:/tmp/source-proof.sh:ro" \
  "$IMAGE_NAME" \
  bash -lc '
    set -euo pipefail
    rm -f -- /node_modules
    apt-get update
    DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends curl
    rm -rf /var/lib/apt/lists/*
    command -v curl >/dev/null
    install -d -o appuser -g appuser "$HOME"
    exec runuser -u appuser -- env \
      HOME="$HOME" \
      MAX_NO_ONBOARD="$MAX_NO_ONBOARD" \
      MAX_NO_PROMPT="$MAX_NO_PROMPT" \
      COREPACK_ENABLE_DOWNLOAD_PROMPT="$COREPACK_ENABLE_DOWNLOAD_PROMPT" \
      MAX_SOURCE_SHA="$MAX_SOURCE_SHA" \
      bash /tmp/source-proof.sh
  ' >/dev/null

docker_e2e_wait_for_proof "$HOSTED_PROOF_CONTAINER" 1200
docker logs "$HOSTED_PROOF_CONTAINER"
docker_e2e_wait_for_proof "$SOURCE_PROOF_CONTAINER" 1200
docker logs "$SOURCE_PROOF_CONTAINER"
echo "CLI installer distribution proof passed."
