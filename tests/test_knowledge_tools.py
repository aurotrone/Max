"""Knowledge tools core loop ke registry pe live: asli dispatch, asli faiss, asli file.

Round 8 (m376 point 5): vector_db + document_query ko core loop ke tool system
(tools/registry) se joda gaya — ye tests registry.dispatch (asli execution path)
se chalte hain, seedha helper call nahi.
"""
import json
import pathlib

import tools.knowledge_tools  # noqa: F401  (import = registration)
from tools.registry import registry


def _as_dict(out):
    """Dispatch ka result contract string hai; JSON string ko dict bana lo."""
    if isinstance(out, str):
        return json.loads(out)
    return out


def test_tools_registered_in_core_registry():
    e1 = registry.get_entry("knowledge")
    e2 = registry.get_entry("document_query")
    assert e1 is not None and e2 is not None, "knowledge/document_query registry me nahi"
    assert registry.get_toolset_for_tool("knowledge") == "knowledge"
    assert registry.get_toolset_for_tool("document_query") == "knowledge"


def test_knowledge_add_search_live_dispatch():
    out = _as_dict(registry.dispatch("knowledge", {"action": "clear"}))
    assert out.get("cleared") is True, out
    out = _as_dict(registry.dispatch("knowledge", {
        "action": "add",
        "texts": ["Max ka RAG engine faiss par chalta hai aur deterministic embeddings use karta hai.",
                  "Max ka Telegram gateway messages ko brain tak pahunchata hai."],
        "metadata": {"topic": "max"},
    }))
    assert out.get("added") == 2, out
    out = _as_dict(registry.dispatch("knowledge", {"action": "search", "query": "faiss RAG embeddings", "k": 2}))
    res = out.get("results") or []
    assert any("faiss" in r.lower() for r in res), out
    assert out.get("ids") and all(out["ids"]), out


def test_knowledge_delete_live_dispatch():
    out = _as_dict(registry.dispatch("knowledge", {"action": "add", "texts": ["delete-me token zebra"]}))
    ids = out.get("ids")
    assert ids, out
    out = _as_dict(registry.dispatch("knowledge", {"action": "delete", "ids": ids}))
    assert out.get("deleted") == 1, out


def test_document_query_live_dispatch_real_file():
    p = pathlib.Path("/tmp/max_knowledge_dq.txt")
    p.write_text(
        "Max ka document query engine files ko chunks me todta hai aur vector db me index karta hai. " * 30,
        encoding="utf-8")
    out = _as_dict(registry.dispatch("document_query", {
        "path": str(p),
        "questions": ["vector db me index kaise hota hai?"],
        "k": 2,
    }))
    assert out.get("indexed_chunks", 0) > 1, out
    ans = (out.get("answers") or {}).get("vector db me index kaise hota hai?") or []
    assert ans and any("chunks" in a for a in ans), out


def test_dispatch_errors_normalized():
    out = _as_dict(registry.dispatch("knowledge", {"action": "bogus"}))
    assert "error" in out, out
    out = _as_dict(registry.dispatch("document_query", {"path": "/tmp/definitely_missing_file_xyz.txt"}))
    assert "error" in out, out
