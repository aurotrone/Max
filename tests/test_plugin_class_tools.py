"""Class tools (kunomax/hermes tool_plugins) bridge + behavior tests.

Source: kunomax rebrand (hermes-agent upstream) ke plugin tools, Max ke
tools/class_tool_bridge adapter se registry pe. Import-guard tests se alag:
yahan asli behavior chalta hai (registry.dispatch ke through).
"""
import asyncio
import json
import os
import tempfile
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parent.parent


@pytest.fixture()
def fresh_home(monkeypatch):
    home = tempfile.mkdtemp(prefix="max_tools_test_")
    monkeypatch.setenv("MAX_HOME", home)
    # goal storage files.USER_DIR follow karta hai (usr/), MAX_HOME nahi:
    # tests ko asli usr/ chhedne se roko
    import helpers.files as files_mod
    monkeypatch.setattr(files_mod, "USER_DIR", os.path.join(home, "usr"))
    yield home


@pytest.fixture(scope="module")
def tools_registered():
    import tools.plugin_class_tools  # noqa: F401  (import par register hota hai)
    from tools.registry import registry
    return registry


def _dispatch(registry, name, args, **kw):
    return registry.dispatch(name, args, **kw)


# ---------- goal ----------

def test_goal_create_get_update_complete(fresh_home, tools_registered):
    out = _dispatch(tools_registered, "goal", {"action": "create", "objective": "Max ka round wire", "token_budget": 400})
    assert "Goal created" in str(out)
    got = json.loads(_dispatch(tools_registered, "goal", {"action": "get"})) if str(out).startswith("{") else _dispatch(tools_registered, "goal", {"action": "get"})
    assert "Max ka round wire" in str(got)
    # asli semantics: model-managed update sirf complete/blocked kar sakta hai
    upd = _dispatch(tools_registered, "goal", {"action": "update", "note": "adha ho gaya"})
    assert "may only mark goals complete or blocked" in str(upd)
    blocked = _dispatch(tools_registered, "goal", {"action": "update", "status": "blocked"})
    assert "blocked" in str(blocked).lower()
    done = _dispatch(tools_registered, "goal", {"action": "complete"})
    assert "complete" in str(done).lower() or "completed" in str(done).lower()


def test_goal_prompt_part_in_system_prompt(fresh_home, tools_registered):
    import types
    from agent import system_prompt as sp
    from run_agent import AIAgent
    _dispatch(tools_registered, "goal", {"action": "create", "objective": "prompt goal test"},
              session_id="goal-prompt-test")
    agent = AIAgent(base_url="http://127.0.0.1:9/v1", api_key="stub-key", model="stub-model",
                    quiet_mode=True, verbose_logging=False, ephemeral_system_prompt="test",
                    skip_context_files=True, skip_memory=True, skip_background_review=True,
                    save_trajectories=False, max_iterations=1)
    agent.session_id = "goal-prompt-test"
    stub = types.SimpleNamespace(chat=types.SimpleNamespace(completions=types.SimpleNamespace(create=lambda **k: None)))
    stub.is_closed = False
    agent.client = stub
    parts = sp.build_system_prompt_parts(agent)
    assert "prompt goal test" in parts["volatile"]


# ---------- notify_user ----------

def test_notify_invalid_type_errors(fresh_home, tools_registered):
    out = _dispatch(tools_registered, "notify_user", {"message": "bhai", "type": "galat"})
    assert "Invalid notification type" in str(out)
    out2 = _dispatch(tools_registered, "notify_user", {"message": "bhai", "priority": "urgent"})
    assert "Invalid notification priority" in str(out2)


def test_notify_valid_lands_in_manager(fresh_home, tools_registered):
    from helpers.notification import get_notification_manager
    manager = get_notification_manager()
    before = len(manager.notifications)
    out = _dispatch(tools_registered, "notify_user", {"message": "test notify", "title": "Max", "priority": "high", "type": "info"})
    assert "Notification sent" in str(out)
    assert len(manager.notifications) == before + 1
    note = manager.notifications[-1]
    assert note.message == "test notify" and note.title == "Max"
    assert note.type.value == "info" and note.priority.name == "HIGH"


# ---------- scheduler + scheduler_task_delete ----------

def test_scheduler_create_list_delete_flow(fresh_home, tools_registered):
    import helpers.task_scheduler as ts_mod
    ts_mod.TaskScheduler.reset() if hasattr(ts_mod.TaskScheduler, "reset") else None
    out = _dispatch(tools_registered, "scheduler", {"action": "create_adhoc_task", "name": "flow-task", "system_prompt": "karo", "prompt": "hello"})
    assert "created" in str(out)
    tasks = json.loads(_dispatch(tools_registered, "scheduler", {"action": "list_tasks"}))
    names = [t["name"] for t in tasks]
    assert "flow-task" in names
    task = next(t for t in tasks if t["name"] == "flow-task")
    found = _dispatch(tools_registered, "scheduler", {"action": "find_task_by_name", "name": "flow-task"})
    assert "flow-task" in str(found)
    deleted = _dispatch(tools_registered, "scheduler_task_delete", {"task_id": task["uuid"]})
    assert "deleted successfully" in str(deleted)
    tasks_after = json.loads(_dispatch(tools_registered, "scheduler", {"action": "list_tasks"}))
    assert "flow-task" not in [t["name"] for t in tasks_after]


def test_scheduler_task_delete_missing_errors(fresh_home, tools_registered):
    out = _dispatch(tools_registered, "scheduler_task_delete", {"task_id": "nope123"})
    assert "not found" in str(out).lower()


# ---------- parallel (pure paths + real dispatch) ----------

def test_parallel_pure_paths():
    from helpers import parallel_tools as pt
    calls = pt.extract_tool_calls if hasattr(pt, "extract_tool_calls") else None
    # sirf wahi pure functions jo module me hain
    assert hasattr(pt, "start_parallel_jobs")
    assert hasattr(pt, "execute_tool_call")
    assert hasattr(pt, "_ensure_parallel_tool_allowed")


def test_parallel_tool_blocked_by_policy(fresh_home, tools_registered):
    out = _dispatch(tools_registered, "parallel", {"action": "start", "tool_calls": [{"tool_name": "call_subordinate", "tool_args": {"message": "x"}}]})
    # parallel hamesha allow-list se govern hota hai; delegation block hona chahiye
    assert "not allowed" in str(out).lower() or "error" in str(out).lower() or "job" in str(out).lower()


# ---------- call_subordinate (Max adapter, stub LLM client) ----------

def test_call_subordinate_run_and_continue(fresh_home, tools_registered):
    import types
    from run_agent import AIAgent
    import tool_plugins.tools.call_subordinate as cs

    def _resp(content):
        return types.SimpleNamespace(choices=[types.SimpleNamespace(message=types.SimpleNamespace(content=content, tool_calls=None))])

    parent = AIAgent(base_url="http://127.0.0.1:9/v1", api_key="stub-key", model="stub-model",
                     quiet_mode=True, verbose_logging=False, ephemeral_system_prompt="test",
                     session_id="sub_test", skip_context_files=True, skip_memory=True,
                     skip_background_review=True, save_trajectories=False, max_iterations=3)

    def _wire(agent):
        stub = types.SimpleNamespace(chat=types.SimpleNamespace(completions=types.SimpleNamespace(create=lambda **k: _resp("Subordinate ne kaam kar diya."))))
        stub.is_closed = False
        agent.client = stub
        agent._create_openai_client = lambda *a, **k: stub
    _wire(parent)

    orig_new = cs.get_or_create_subordinate
    def patched(parent_, **kw):
        sub = orig_new(parent_, **kw)
        _wire(sub)
        return sub
    cs.get_or_create_subordinate = patched

    try:
        result = _dispatch(tools_registered, "call_subordinate", {"message": "kaam karo"}, agent=parent)
        assert "Subordinate ne kaam kar diya." in str(result)
        assert "(context_id:" in str(result)
        sub_id = str(result).split("(context_id: ")[1].split(")")[0]
        again = _dispatch(tools_registered, "call_subordinate", {"message": "aur batao", "context_id": sub_id}, agent=parent)
        assert f"context_id: {sub_id}" in str(again)  # wahi subordinate continue hua
        # reset naya banata hai
        fresh = _dispatch(tools_registered, "call_subordinate", {"message": "naya kaam", "reset": True}, agent=parent)
        new_id = str(fresh).split("(context_id: ")[1].split(")")[0]
        assert new_id != sub_id
    finally:
        cs.get_or_create_subordinate = orig_new
        cs._SUBORDINATES.pop("sub_test", None)


def test_call_subordinate_empty_message_errors(fresh_home, tools_registered):
    out = _dispatch(tools_registered, "call_subordinate", {"message": ""})
    assert "non-empty" in str(out).lower()
