"""Run the browser-engine CLI with ``python -m browser_engine``."""

import sys

from browser_engine.cli import main

if __name__ == '__main__':
	result = main()
	if result is not None:
		sys.exit(result)
