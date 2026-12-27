"""Max's brain: incoming Message -> reply.

Round 2 (one-pethi): the agent loop is kunomax's own AIAgent (repo root
run_agent.py) — the single shared core. Max's old direct NVIDIA call stays
only as the fallback path so the gateway never dies when the full runtime
cannot start (it keeps its own per-chat memory for that path).
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Callable

from max.core import memory
from max.core.tools import catalog as tool_catalog
from max.providers.nvidia import keys as nvidia_keys, chat as nvidia_chat
from max.config import get

SYSTEM = (
    "Tu Max hai, Aarav Malik ka personal AI agent (Aurotrone team ka member). "
    "Hinglish me seedha, kaam ke jawab de; lambi baaton se bacho. "
    "Pichhli baat-cheet memory me di gayi hai usi ke hisaab se jawab de. "
    "Jahan code mange wahan chhota, chalne wala code de."
)

NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1"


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
        self._agents: dict[int, object] = {}
        self._agent_error: str | None = None

    def register_tool(self, name: str, fn: Callable) -> None:
        self._tools[name] = fn

    # ---- kunomax core agent loop (the one shared brain) ----
    def _agent_for(self, chat_id: int):
        if chat_id in self._agents:
            return self._agents[chat_id]
        from run_agent import AIAgent  # kunomax core, repo root

        ks = nvidia_keys()
        if not ks:
            raise RuntimeError("NVIDIA_API_KEYS missing")
        kwargs = dict(
            base_url=NVIDIA_BASE_URL,
            api_key=ks[0],
            model=get("MAX_MODEL", "") or "nvidia/nemotron-3.5-lightning-30b-a3b",
            quiet_mode=True,
            verbose_logging=False,
            ephemeral_system_prompt=SYSTEM,
        )
        try:  # one kunomax session per Telegram chat
            agent = AIAgent(session_id=f"tg{chat_id}", **kwargs)
        except TypeError:
            agent = AIAgent(**kwargs)
        self._agents[chat_id] = agent
        self._agent_error = None
        return agent

    def _core_reply(self, text: str, chat_id: int) -> str | None:
        try:
            agent = self._agent_for(chat_id)
        except Exception as exc:  # full runtime unavailable -> fallback path
            self._agent_error = f"{exc.__class__.__name__}: {exc}"
            return None
        try:
            result = agent.run_conversation(text)
        except Exception as exc:
            self._agent_error = f"turn {exc.__class__.__name__}: {exc}"
            return None
        reply = (result or {}).get("final_response") or ""
        if isinstance(reply, str) and reply.strip():
            return reply.strip()
        self._agent_error = "empty final_response"
        return None

    def reply(self, message: Message) -> str:
        text = (message.text or "").strip()
        if not text:
            return "Samajh nahi aaya, text bhejo."
        lowered = text.lower()
        if lowered in {"/start", "hi", "hello", "hey"}:
            return "Max online. Bolo, kya karna hai?"
        if lowered == "/help":
            return "Max commands:\n" + ("\n".join(tool_catalog(next(iter(self._agents.values()), None))) or "(abhi koi tool nahi)")
        if lowered == "/forget":
            memory.clear(message.chat_id)
            return "Is chat ki memory clear kar di."
        if lowered == "/status":
            state = "kunomax core brain" if not self._agent_error else f"fallback brain ({self._agent_error})"
            return f"Max zinda hai, Telegram gateway chal raha hai, brain: {state}."
        core = self._core_reply(text, message.chat_id)
        if core is not None:
            return core
        convo = memory.history(message.chat_id)
        convo.append({"role": "user", "content": text})
        try:
            reply = nvidia_chat([{"role": "system", "content": SYSTEM}, *convo])
        except Exception as exc:  # never die on provider trouble
            reply = f"LLM down hai ({exc.__class__.__name__}); thodi der baad try kar."
        memory.remember(message.chat_id, "user", text)
        memory.remember(message.chat_id, "assistant", reply)
        return reply
