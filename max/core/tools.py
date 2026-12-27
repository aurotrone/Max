"""Tool registry: named callables Max /commands se ya brain se chala sakta hai."""
from __future__ import annotations

from typing import Callable

REGISTRY: dict[str, tuple[Callable[..., str], str]] = {}


def register(name: str, fn: Callable[..., str], help_text: str = "") -> None:
    REGISTRY[name] = (fn, help_text)


def run(name: str, *args: object) -> str:
    if name not in REGISTRY:
        raise KeyError(f"tool '{name}' registered nahi hai")
    return REGISTRY[name][0](*args)


def catalog() -> list[str]:
    return [f"/{name}: {help_ or fn.__doc__ or ''}".strip() for name, (fn, help_) in sorted(REGISTRY.items())]
