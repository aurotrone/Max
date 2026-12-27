#!/bin/sh
[ "$HOME" = "$MAX_STATE_DIR" ] || exit 1
[ "$HOME" = "$TMPDIR" ] || exit 2
[ "$HOME" = "$TMP" ] || exit 3
[ "$HOME" = "$TEMP" ] || exit 4
[ "$MAX_CONFIG_PATH" = "$HOME/max.json" ] || exit 5
[ -z "${CODEX_HOME-}" ] || exit 6
[ "$#" = 1 ] && [ "$1" = --version ] || exit 7
printf 'synthetic probe\n' > "$HOME/probe-ran"
printf 'Max 2026.10.1\n'
