"""python -m browser_engine.mcp: the 0.x module form of `browser-engine --mcp`, with the same own Chromium (never the user's
Chrome) and quiet stdout."""

import sys

from browser_engine.cli import _run_mcp_server

if __name__ == '__main__':
	sys.exit(_run_mcp_server('python -m browser_engine.mcp'))
