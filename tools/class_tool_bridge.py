"""Ek-pethi bridge: hermes-style class Tools (tool_plugins/) ko Max ke registry
handler contract par adapt karta hai.

Max core ka tool system handler-based hai (registry.register + handler(args));
kunomax/hermes ke plugin tools class-based hain (Tool subclass, self.agent,
Response(message=...)). Ye bridge dono ko jodta hai: ek hi adapter, har class
tool isi se register hota hai (response/parallel/call_subordinate wrappers sab
isi pattern pe).

Agent surface: dispatcher kwargs me agent aaye to wahi asli agent; warna
ToolAgentShim (real in-memory log, prompts/ se real prompt reads, registry ke
class tools ka get_tool resolver) — direct registry.dispatch calls (tests)
ke liye. Koi fake tool-result nahi: log entries real hain, tool execution
registry handlers ke through asli chalti hai.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Callable

from helpers.tool import Tool, Response
from tools.registry import registry

# Bridge ke through register kiye gaye class tools: name -> class
_CLASS_TOOLS: dict[str, type[Tool]] = {}


@dataclass
class _ShimLogEntry:
    heading: str
    kvps: dict | None
    id: int
    content: str = ""

    def update(self, content: str = "", **kw):
        self.content = content
        return self


class _ShimLog:
    """Real in-memory log list (get_log_object ka sink)."""

    def __init__(self) -> None:
        self.entries: list[dict] = []

    def log(self, type: str = "", heading: str = "", content: str = "",
            kvps: dict | None = None, _tool_name: str = "", id=None, **kw):
        entry = _ShimLogEntry(heading=heading, kvps=kvps, id=len(self.entries) + 1, content=content)
        self.entries.append({"type": type, "heading": heading, "kvps": kvps})
        return entry


class _ShimContext:
    def __init__(self, context_id: str) -> None:
        self.id = context_id
        self.log = _ShimLog()


class ToolAgentShim:
    """hermes agent surface ka minimal real adapter (tests + direct dispatch ke
    liye): asli log list, prompts/ se asli prompt file reads, registry me
    registered class tools ka asli get_tool resolver."""

    def __init__(self, context_id: str = "tool-shim", toolsets: list[str] | None = None) -> None:
        self.context = _ShimContext(context_id)
        self.agent_name = "max"
        self.session_id = context_id
        self.number = 0
        self.loop_data = _loop_data()
        self._data: dict[str, Any] = {}
        self._history: list[dict] = []

    def read_prompt(self, path: str, **vars) -> str:
        from pathlib import Path
        prompt_file = Path("prompts") / path
        if prompt_file.exists():
            text = prompt_file.read_text()
            for key, value in vars.items():
                text = text.replace("{{" + key + "}}", str(value))
            return text
        return ""

    async def handle_intervention(self, *args, **kwargs):
        return None

    def hist_add_tool_result(self, name: str, result: str, **kw):
        self._history.append({"tool": name, "result": result})
        return self._history[-1]

    def hist_add_message(self, is_user: bool, content: str = "", tokens: int = 0, **kw):
        self._history.append({"user": is_user, "content": content})
        return self._history[-1]

    def get_data(self, key: str, default: Any = None) -> Any:
        return self._data.get(key, default)

    def set_data(self, key: str, value: Any) -> None:
        self._data[key] = value

    def get_tool(self, name: str, method: str | None = None, args: dict | None = None,
                 message: str = "", loop_data=None, **kw) -> Tool | None:
        """Class-tool resolver: sirf bridge ke through register hue tools."""
        cls = _CLASS_TOOLS.get(name)
        if not cls:
            return None
        return cls(agent=self, name=name, method=method, args=dict(args or {}),
                   message=message, loop_data=loop_data)


def _loop_data():
    from helpers.tool import LoopData
    return LoopData()


def _shim_agent(kwargs: dict) -> Any:
    """Asli agent pehle (dispatcher context kwargs), warna shim; shim ka context
    id dispatcher ke session/conversation id se aata hai (live loop me goal,
    notify, scheduler sab isi session key par lagte hain)."""
    agent = kwargs.get("agent") or kwargs.get("parent_agent")
    if agent is not None:
        return agent
    context_id = str(kwargs.get("session_id") or kwargs.get("conversation_id") or "tool-shim")
    return ToolAgentShim(context_id=context_id)


def class_tool_result(resp: Any) -> str:
    """hermes Response -> Max registry result. Registry contract sirf string
    leta hai, to hermes ke `additional` hints (jaise subordinate ka context_id)
    message ke aakhri line me aa jaate hain."""
    if isinstance(resp, Response):
        message = resp.message or ""
        if resp.additional:
            extras = "; ".join(f"{k}: {v}" for k, v in resp.additional.items())
            message = f"{message}\n({extras})" if message else extras
        return message
    if isinstance(resp, str):
        return resp
    return str(resp)


def register_class_tool(cls: type[Tool], name: str, toolset: str, schema: dict,
                        emoji: str = "", description: str = "",
                        safe_for_parallel: bool = True) -> None:
    """Ek class tool ko registry me register karo (handler bridge)."""
    _CLASS_TOOLS[name] = cls

    async def handler(args: dict, **kw):
        agent = _shim_agent(kw)
        tool = cls(agent=agent, name=name, method=None, args=dict(args or {}),
                   message="", loop_data=None)
        resp = await tool.execute(**dict(args or {}))
        return class_tool_result(resp)

    registry.register(name=name, toolset=toolset, schema=schema, handler=handler,
                      is_async=True, emoji=emoji, description=description)
