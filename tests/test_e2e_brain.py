"""Brain end-to-end: asli AIAgent loop, stubbed LLM, asli registry + faiss.

Round 8.2 (m377 point 2): proof ki brain ka poora turn chalta hai — LLM ko
knowledge/document_query schemas dikhte hain, brain ka scripted tool-call asli
tool_executor + registry + faiss se chalta hai, aur result final response tak
pahunchta hai. LLM stub hai (network nahi); tool surface, turn loop, tool
execution, vector store sab asli.
"""
import json
import sys
import types
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from run_agent import AIAgent  # noqa: E402
from tools import knowledge_tools  # noqa: F401,E402  (import = registration)


def _resp(content=None, tool_calls=None):
    choice = types.SimpleNamespace(
        message=types.SimpleNamespace(content=content, tool_calls=tool_calls),
        finish_reason="tool_calls" if tool_calls else "stop")
    return types.SimpleNamespace(
        choices=[choice], model="stub-model", id="e2e", created=0, object="chat.completion",
        usage=types.SimpleNamespace(total_tokens=10))


def _tool_call(name, args, call_id="c1"):
    return types.SimpleNamespace(
        id=call_id, type="function",
        function=types.SimpleNamespace(name=name, arguments=json.dumps(args)))


def _agent():
    return AIAgent(
        base_url="http://127.0.0.1:9/v1", api_key="stub-key", model="stub-model",
        quiet_mode=True, verbose_logging=False, ephemeral_system_prompt="E2E test prompt.",
        session_id="e2e_brain", skip_context_files=True, skip_memory=True,
        skip_background_review=True, save_trajectories=False,
        enabled_toolsets=["knowledge"], max_iterations=5,
    )


def _wire_stub(agent, create):
    """Client creation ke dono raaston par stub: initial + rebuild (rotation)."""
    stub = types.SimpleNamespace(
        chat=types.SimpleNamespace(completions=types.SimpleNamespace(create=create)))
    stub.is_closed = False
    agent.client = stub
    agent._create_openai_client = lambda *a, **k: stub
    return stub


def _tool_msgs(result):
    out = []
    for m in result.get("messages", []):
        if m.get("role") == "tool":
            c = m.get("content", "")
            out.append(json.loads(c) if isinstance(c, str) else c)
    return out


def test_brain_knowledge_end_to_end():
    agent = _agent()
    # Brain ke tool surface me dono knowledge tools hain
    assert "knowledge" in agent.valid_tool_names, "knowledge brain ke tool surface me nahi"
    assert "document_query" in agent.valid_tool_names, "document_query brain ke tool surface me nahi"

    seen_tools = []

    def create(**kwargs):
        seen_tools.append([t["function"]["name"] for t in (kwargs.get("tools") or [])])
        if len(seen_tools) == 1:
            return _resp(tool_calls=[_tool_call("knowledge", {
                "action": "add",
                "texts": ["Max ka brain end-to-end test faiss par tool chunta hai."],
                "metadata": {"topic": "e2e"},
            })])
        if len(seen_tools) == 2:
            return _resp(tool_calls=[_tool_call("knowledge", {
                "action": "search", "query": "brain end-to-end faiss", "k": 3,
            }, call_id="c2")])
        return _resp(content="E2E ho gaya: brain ne tool chuna aur faiss se result mila.")

    _wire_stub(agent, create)
    result = agent.run_conversation("e2e: knowledge test")

    # LLM ki pehli request me knowledge ka schema tha (brain ne offer kiya)
    assert seen_tools, "brain ne LLM ko request hi nahi bheji"
    assert "knowledge" in seen_tools[0], f"knowledge schema LLM ko nahi dikha: {seen_tools[0]}"
    # Poora turn complete hua
    assert result.get("completed") is True, result.get("turn_exit_reason")
    assert result.get("tool_calls_attempted", 0) >= 2, result.get("tool_calls_attempted")
    # Real dispatch: add ne "added" diya, search ne asli faiss results diye
    outs = _tool_msgs(result)
    assert outs and outs[0].get("added") == 1, outs[:1]
    assert any("brain" in (r or "").lower() for r in (outs[1].get("results") or [])), outs[1]
    assert result.get("final_response"), result
    assert "brain ne tool chuna" in result["final_response"]


def test_brain_document_query_end_to_end(tmp_path):
    agent = _agent()
    p = tmp_path / "dq_e2e.txt"
    p.write_text("Max ka document query engine files ko chunks me todta hai aur vector db me index karta hai. " * 20,
                 encoding="utf-8")
    seen = []

    def create(**kwargs):
        seen.append([t["function"]["name"] for t in (kwargs.get("tools") or [])])
        if len(seen) == 1:
            return _resp(tool_calls=[_tool_call("document_query", {
                "path": str(p), "questions": ["vector db me index kaise hota hai?"],
            })])
        return _resp(content="Document query se jawab mil gaya.")

    _wire_stub(agent, create)
    result = agent.run_conversation("e2e: document_query test")
    assert "document_query" in seen[0], f"document_query schema LLM ko nahi dikha: {seen[0]}"
    assert result.get("completed") is True, result.get("turn_exit_reason")
    outs = _tool_msgs(result)
    assert outs, "document_query ka tool result messages me nahi"
    first = outs[0] if isinstance(outs[0], dict) else {}
    assert first.get("answers"), first
    assert result.get("final_response")
