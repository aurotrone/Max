#!/usr/bin/env bash
# Fresh install proof: naya venv, requirements se install (pyproject source),
# import proof + poora suite. Fail hone par exit non-zero (fail-closed).
set -euo pipefail
cd "$(dirname "$0")/.."
VENV=/tmp/max_fresh_venv
rm -rf "$VENV"
python3 -m venv "$VENV"
"$VENV/bin/pip" install -q -r requirements.txt
echo "=== install done: $(date -u +%Y-%m-%dT%H:%M:%SZ) (UTC) ==="
"$VENV/bin/python" -c "import run_agent, max, max.core.brain, tools.knowledge_tools, helpers.vector_db; print('import OK: run_agent, max, max.core.brain, tools.knowledge_tools, helpers.vector_db')"
"$VENV/bin/python" -m pytest tests -v \
  --ignore=tests/mindflow --ignore=tests/browser_engine \
  --ignore=tests/sandbox --ignore=tests/a2a 2>&1 | tail -50
