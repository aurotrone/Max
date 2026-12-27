"""Max's brain: incoming Message -> reply, with per-chat memory."""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Callable

from max.core import memory
from max.core.tools import catalog as tool_catalog

SYSTEM = (
    "Tu Max hai, Aarav Malik ka personal AI agent (Aurotrone team ka member). "
    "Hinglish me seedha, kaam ke jawab de; lambi baaton se bacho. "
    "Pichhli baat-cheet memory me di gayi hai usi ke hisaab se jawab de. "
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
        if lowered == "/help":
            return "Max commands:\n" + ("\n".join(tool_catalog()) or "(abhi koi tool nahi)")
        if lowered == "/forget":
            memory.clear(message.chat_id)
            return "Is chat ki memory clear kar di."
        if lowered == "/status":
            return "Max zinda hai, Telegram gateway chal raha hai, NVIDIA brain wired hai."
        convo = memory.history(message.chat_id)
        convo.append({"role": "user", "content": text})
        try:
            from max.providers.nvidia import chat
            reply = chat([{"role": "system", "content": SYSTEM}, *convo])
        except Exception as exc:  # never die on provider trouble
            reply = f"LLM down hai ({exc.__class__.__name__}); thodi der baad try kar."
        memory.remember(message.chat_id, "user", text)
        memory.remember(message.chat_id, "assistant", reply)
        return reply
