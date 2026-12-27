"""Max's brain: the reply loop. Grows into the full agent loop."""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Callable


@dataclass
class Message:
    chat_id: int
    user_id: int
    text: str
    reply_to: int | None = None
    meta: dict = field(default_factory=dict)


class Brain:
    """Turns an incoming Message into a reply.

    This seam is where the absorbed agent loop lands: routing, tools,
    skills, browser control, memory recall. Until then it answers honestly.
    """

    def __init__(self) -> None:
        self._tools: dict[str, Callable] = {}

    def register_tool(self, name: str, fn: Callable) -> None:
        self._tools[name] = fn

    def reply(self, message: Message) -> str:
        if not message.text:
            return "Samajh nahi aaya - text bhejo."
        lowered = message.text.strip().lower()
        if lowered in {"/start", "hi", "hello", "hey"}:
            return "Max online. Bolo, kya karna hai?"
        return (
            "Main abhi skeleton mode me hoon - poora agent loop abhi port ho "
            "raha hai. Tera message aaya: " + message.text
        )
