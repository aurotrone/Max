"""Max's brain: incoming Message -> reply. The agent loop lands here."""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Callable

SYSTEM = (
    "Tu Max hai, Aarav Malik ka personal AI agent (Aurotrone team ka member). "
    "Hinglish me seedha, kaam ke jawab de; lambi baaton se bacho. "
    "Jahan code mange wahan chhota, chalne wala code de."
)


@dataclass
class Message:
    chat_id: int
    user_id: int
    text: str
    reply_to: int | None = None
    meta: dict = field(default_factory=dict)


class Brain:
    def __init__(self) -> None:
        self._tools: dict[str, Callable] = {}

    def register_tool(self, name: str, fn: Callable) -> None:
        self._tools[name] = fn

    def reply(self, message: Message) -> str:
        text = (message.text or "").strip()
        if not text:
            return "Samajh nahi aaya, text bhejo."
        lowered = text.lower()
        if lowered in {"/start", "hi", "hello", "hey"}:
            return "Max online. Bolo, kya karna hai?"
        try:
            from max.providers.nvidia import chat
            return chat([
                {"role": "system", "content": SYSTEM},
                {"role": "user", "content": text},
            ])
        except Exception as exc:  # never die on provider trouble
            return f"LLM down hai ({exc.__class__.__name__}); thodi der baad try kar."
