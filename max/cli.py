"""Max CLI: `max run` starts the Telegram gateway."""
import sys

from max.gateway.telegram import run


def main() -> None:
    once = "--once" in sys.argv
    run(once=once)


if __name__ == "__main__":
    main()
