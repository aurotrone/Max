"""call_subordinate: kunomax/hermes ke Delegation tool ka Max adapter.

Source: tool_plugins/tools/call_subordinate.py (kunomax rebrand, hermes-agent
upstream). hermes ka AgentContext / message_queue / persist_chat machinery Max
core me abhi nahi hai (r10 orchestrator round), to subordinate lifecycle yahan
Max ke AIAgent par hai: per-parent in-memory registry (session-scope), run
ek message ka run_conversation, result uska final_response.

jo hermes me tha aur yahan kya hua:
- get_or_create_subordinate: AgentContext tree -> in-memory per-parent registry
  (reset/context-continue logic barkarar).
- run_subordinate: monologue() -> AIAgent.run_conversation (final_response).
- profile/attachments/model-override: hermes projects + plugin_model_config Max
  me nahi; single default profile, parent ke model settings inherit.
"""
from __future__ import annotations

import asyncio
import uuid
from typing import Any

from helpers.errors import RepairableException
from helpers.tool import Tool, Response, coerce_bool

# registry: parent id -> {subordinate id: AIAgent}; Max core me session-scoped
_SUBORDINATES: dict[str, dict[str, Any]] = {}
_DEFAULT_SLOT = "default"
_MAX_DEPTH = 2
_DEPTH: dict[str, int] = {}


def get_or_create_subordinate(parent: Any, *, message: str = "", reset: bool = False,
                              name: str = "", context_id: str = "") -> Any:
    from run_agent import AIAgent
    parent_id = str(getattr(parent, "session_id", "") or "parent")
    depth = _DEPTH.get(parent_id, 0)

    if context_id:
        for bucket in _SUBORDINATES.values():
            if context_id in bucket:
                subordinate = bucket[context_id]
                if reset:
                    raise RepairableException(
                        "`context_id` continues an existing subordinate and requires reset=false. "
                        "Omit `context_id` to create a fresh subordinate.")
                return subordinate
        raise RepairableException(f"Subordinate context '{context_id}' was not found.")

    bucket = _SUBORDINATES.setdefault(parent_id, {})
    if not reset and bucket:
        return next(iter(bucket.values()))
    if depth >= _MAX_DEPTH:
        raise RepairableException(
            f"Subordinate depth limit ({_MAX_DEPTH}) reached; ek aur level create nahi hoga.")

    kwargs: dict[str, Any] = {}
    for attr in ("base_url", "api_key", "model"):
        value = getattr(parent, attr, None)
        if value:
            kwargs[attr] = value
    toolsets = getattr(parent, "enabled_toolsets", None)
    if toolsets:
        # recursion se bachne ke liye parent ke set se delegation hata do
        kwargs["enabled_toolsets"] = [t for t in toolsets if t != "call_subordinate"]
    subordinate = AIAgent(quiet_mode=True, skip_memory=True, save_trajectories=False, **kwargs)
    subordinate.session_id = f"sub_{uuid.uuid4().hex[:8]}"
    bucket[subordinate.session_id] = subordinate
    _DEPTH[subordinate.session_id] = depth + 1
    return subordinate


async def run_subordinate(subordinate: Any, message: str, attachments: list[str] | None = None) -> str:
    assignment = str(message or "").strip()
    if not assignment:
        raise RepairableException("call_subordinate requires a non-empty `message`.")
    if attachments:
        assignment += "\n\nAttachments: " + ", ".join(str(a) for a in attachments)
    # run_conversation sync hai; tool loop ko block na kare
    result = await asyncio.to_thread(subordinate.run_conversation, assignment)
    return str(result.get("final_response") or "")


class Delegation(Tool):
    """Ek subordinate AIAgent ko ek kaam do, uska final response wapas lo."""

    async def execute(self, message: str = "", reset: str = "", context_id: str = "", **kwargs):
        if not str(message or "").strip():
            raise RepairableException("call_subordinate requires a non-empty `message`.")
        subordinate = get_or_create_subordinate(
            self.agent,
            message=message,
            reset=coerce_bool(reset, False),
            name=str(kwargs.get("name", "")),
            context_id=str(context_id or kwargs.get("agent_id", "")),
        )
        result = await run_subordinate(subordinate, message, kwargs.get("attachments"))
        return Response(
            message=result,
            break_loop=False,
            additional={"context_id": getattr(subordinate, "session_id", "")},
        )

    def get_log_object(self):
        return self.agent.context.log.log(
            type="subagent",
            heading="icon://communication Calling Subordinate Agent",
            content="",
            kvps=self.args,
        )
