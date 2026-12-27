"""Tool catalog for /help: Max ke tools kunomax core ke toolsets se aate hain.

Round 2 (one-pethi): kunomax core ka toolset hi ek registry hai; Max ka purana
local REGISTRY retire. catalog() jab tak koi agent cached nahi hai ek summary
deta hai, cached agent ke sath uske real tool names.
"""
from __future__ import annotations

from typing import Any

_CORE_SUMMARY = (
    "Tools kunomax core ke toolsets se chalte hain: execute_code, terminal, "
    "read_file, write_file, search_files, patch, memory, browser, web search, "
    "delegate_task, desktop_preview, process_manage, manage_connections aur bhi."
)


def catalog(agent: Any = None) -> list[str]:
    names = [getattr(t, "name", "") for t in (getattr(agent, "tools", None) or [])]
    names = [n for n in names if n]
    if names:
        return [f"{n}: kunomax core tool" for n in names]
    return [_CORE_SUMMARY]
