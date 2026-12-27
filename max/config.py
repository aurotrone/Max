"""Max configuration: loads KEY=VALUE pairs from ~/.max/env."""
from __future__ import annotations

import os
from pathlib import Path

ENV_PATH = Path(os.environ.get("MAX_ENV_PATH", Path.home() / ".max" / "env"))


def load_env(path: Path | None = None) -> dict[str, str]:
    path = path or ENV_PATH
    values: dict[str, str] = {}
    if path.exists():
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, value = line.partition("=")
            values[key.strip()] = value.strip()
    return values


def get(key: str, default: str | None = None, path: Path | None = None) -> str | None:
    env = load_env(path)
    return os.environ.get(key) or env.get(key) or default
