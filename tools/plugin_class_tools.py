"""Class tools (kunomax/hermes tool_plugins) ko Max registry pe register karta hai,
tools/class_tool_bridge ke ek-pethi adapter se.

Tools: goal, notify_user, search_engine, scheduler, parallel, scheduler_task_delete.
Har schema us tool ke asli args se banaya gaya hai (plugin code padh ke).
"""
from __future__ import annotations

from tools.class_tool_bridge import register_class_tool


def _obj(properties: dict, required: list[str] | None = None,
         extra: bool = True) -> dict:
    params: dict = {"type": "object", "properties": properties}
    if required:
        params["required"] = required
    params["additionalProperties"] = extra
    return {"parameters": params}


def register_plugin_class_tools() -> None:
    # ---- goal (tool_plugins/_goal/tools/goal.py) ----
    from tool_plugins._goal.tools.goal import GoalTool
    register_class_tool(
        GoalTool, "goal", "goal",
        _obj({
            "action": {"type": "string", "enum": ["get", "show", "status", "create", "set",
                                                  "update", "complete", "blocked"]},
            "objective": {"type": "string"},
            "status": {"type": "string"},
            "note": {"type": "string"},
            "token_budget": {"type": "integer"},
        }),
        emoji="🎯", description="Track the current goal: create, update, complete, block or show it.")

    # ---- notify_user (tool_plugins/_notify_user/tools/notify_user.py) ----
    from tool_plugins._notify_user.tools.notify_user import NotifyUserTool
    register_class_tool(
        NotifyUserTool, "notify_user", "notify",
        _obj({
            "message": {"type": "string"},
            "title": {"type": "string"},
            "detail": {"type": "string"},
            "type": {"type": "string", "enum": ["info", "warning", "error", "success"]},
            "priority": {"type": "string", "enum": ["normal", "high"]},
        }, required=["message"]),
        emoji="🔔", description="Notify the user with a message (toast/log surface).")

    # ---- search_engine (tool_plugins/_search_engine/tools/search_engine.py) ----
    from tool_plugins._search_engine.tools.search_engine import SearchEngine
    register_class_tool(
        SearchEngine, "search_engine", "search",
        _obj({"query": {"type": "string"}}, required=["query"]),
        emoji="🔍", description="Search the web via the local SearXNG instance.")

    # ---- scheduler (tool_plugins/_scheduler/tools/scheduler.py) ----
    from tool_plugins._scheduler.tools.scheduler import SchedulerTool
    register_class_tool(
        SchedulerTool, "scheduler", "scheduler",
        _obj({
            "action": {"type": "string", "enum": ["list_tasks", "find_task_by_name", "show_task",
                                                  "run_task", "delete_task", "update_task",
                                                  "create_scheduled_task", "create_adhoc_task",
                                                  "create_planned_task", "wait_for_task"]},
            "name": {"type": "string"}, "uuid": {"type": "string"},
            "task_name": {"type": "string"}, "plan": {"type": "object"},
            "timezone": {"type": "string"}, "dedicated_context": {"type": "boolean"},
        }),
        emoji="⏰", description="Create, update, list, run or delete scheduled/ad-hoc/planned tasks.")

    # ---- scheduler_task_delete (tool_plugins/_scheduler/api/scheduler_task_delete.py) ----
    from tool_plugins._scheduler.api.scheduler_task_delete import SchedulerTaskDelete
    register_class_tool(
        SchedulerTaskDelete, "scheduler_task_delete", "scheduler",
        _obj({"task_id": {"type": "string"}, "timezone": {"type": "string"}},
             required=["task_id"]),
        emoji="🗑️", description="Delete a scheduler task by ID (cancels a running task first).")

    # ---- call_subordinate (tool_plugins/tools/call_subordinate.py, Max adapter) ----
    from tool_plugins.tools.call_subordinate import Delegation
    register_class_tool(
        Delegation, "call_subordinate", "task",
        _obj({"message": {"type": "string"}, "reset": {"type": "boolean"},
              "context_id": {"type": "string"}, "name": {"type": "string"}},
             required=["message"]),
        emoji="🤖", description="Delegate one task to a subordinate Max agent and return its final response.")

    # ---- parallel (tool_plugins/tools/parallel.py) ----
    from tool_plugins.tools.parallel import ParallelTool
    register_class_tool(
        ParallelTool, "parallel", "parallel",
        _obj({
            "action": {"type": "string", "enum": ["start", "background", "collect",
                                                  "await", "wait", "cancel"]},
            "tool_calls": {"type": "array", "items": {"type": "object"}},
            "job_ids": {"type": "array", "items": {"type": "string"}},
            "timeout": {"type": "integer"}, "wait": {"type": "boolean"},
        }),
        emoji="🔀", description="Run several registered tools in parallel and await/collect results.")


register_plugin_class_tools()
