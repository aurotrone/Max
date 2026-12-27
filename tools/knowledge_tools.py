#!/usr/bin/env python3
"""Knowledge tools: auro-mind ka vector engine (helpers/vector_db) aur kun-zero ka
document parser (tool_plugins/_document_query) core loop ke tool registry pe.

Do tools:
- ``knowledge``: documents vector db me add/search/delete/clear (real faiss index).
- ``document_query``: local file parse + chunk + index, sawal ke top chunks wapas
  (retrieval QA, no LLM - LLM QA loop r9 orchestrator ke saath aayega).

Embeddings: deterministic bag-of-words (dim 256) default — repo me abhi koi
external embedding provider wired nahi hai; jab providers round aayega, wahi
provider yahan pass hoga. API contract same rahega (Embeddings interface).
"""
import json
import logging
import mimetypes
import pathlib

from langchain_core.documents import Document
from langchain_core.embeddings import Embeddings

from tools.registry import registry, tool_error

logger = logging.getLogger(__name__)

_DIM = 256


class _HashEmbeddings(Embeddings):
    """Deterministic bag-of-words embedding: token hash par weight (tests wala hi)."""

    def _vec(self, text: str):
        import hashlib

        v = [0.0] * _DIM
        for tok in text.lower().split():
            h = int(hashlib.md5(tok.encode()).hexdigest(), 16)
            v[h % _DIM] += 1.0
        n = sum(x * x for x in v) ** 0.5 or 1.0
        return [x / n for x in v]

    def embed_query(self, text: str):
        return self._vec(text)

    def embed_documents(self, texts):
        return [self._vec(t) for t in texts]


_db: "VectorDB | None" = None


def get_knowledge_db():
    """Process-wide knowledge store (lazy; tests 'clear' se reset kar sakte hain)."""
    global _db
    if _db is None:
        from helpers.vector_db import VectorDB

        _db = VectorDB(_HashEmbeddings(), cache=False)
    return _db


def reset_knowledge_db() -> None:
    global _db
    _db = None


async def _knowledge_handler(args: dict, **kw):
    from helpers.vector_db import format_docs_plain

    action = args.get("action", "search")
    db = get_knowledge_db()
    if action == "add":
        texts = args.get("texts") or []
        if not texts:
            return tool_error("add ke liye texts chahiye")
        meta = args.get("metadata") or {}
        docs = [Document(page_content=str(t), metadata=dict(meta)) for t in texts]
        ids = await db.insert_documents(docs)
        return json.dumps({"added": len(ids), "ids": ids}, ensure_ascii=False)
    if action == "search":
        query = args.get("query") or ""
        if not query:
            return tool_error("search ke liye query chahiye")
        docs = await db.search_by_similarity_threshold(
            query, limit=int(args.get("k") or 5), threshold=float(args.get("threshold", 0.1)),
            filter=args.get("filter") or "")
        return json.dumps({"results": format_docs_plain(docs),
                           "ids": [d.metadata.get("id") for d in docs]}, ensure_ascii=False)
    if action == "delete":
        ids = args.get("ids") or []
        if not ids:
            return tool_error("delete ke liye ids chahiye (search se milte hain)")
        await db.delete_documents_by_ids([str(i) for i in ids])
        return json.dumps({"deleted": len(ids)})
    if action == "clear":
        reset_knowledge_db()  # in-memory store: singleton drop = poori safai
        return json.dumps({"cleared": True})
    return tool_error(f"unknown action: {action}")


async def _document_query_handler(args: dict, **kw):
    from tool_plugins._document_query.helpers.document_query import DocumentQueryStore
    from tool_plugins._document_query.helpers.fetch import FetchedDocument
    from tool_plugins._document_query.helpers.parsers import get_parsers_for_mimetype
    from helpers.vector_db import format_docs_plain

    path = str(args.get("path") or "").removeprefix("file://")
    if not path:
        return tool_error("path chahiye")
    p = pathlib.Path(path)
    if not p.is_file():
        return tool_error(f"file nahi mili: {path}")
    mimetype = mimetypes.guess_type(p.name)[0] or "text/plain"
    parser = get_parsers_for_mimetype(mimetype)
    if not parser:
        parser = get_parsers_for_mimetype("text/plain")
    doc = FetchedDocument(uri=f"file://{path}", scheme="file", mimetype=mimetype,
                          content=p.read_bytes(), charset="utf-8")
    text = parser[0]._parse_sync(doc, {})
    chunks = DocumentQueryStore._split_text(text, chunk_size=400, chunk_overlap=50)
    db = get_knowledge_db()
    docs = [Document(page_content=c, metadata={"source": str(p), "chunk": i})
            for i, c in enumerate(chunks)]
    await db.insert_documents(docs)
    questions = args.get("questions") or []
    k = int(args.get("k") or 3)
    answers = {}
    for q in questions:
        hits = await db.search_by_similarity_threshold(q, limit=k, threshold=0.1, filter="")
        answers[q] = format_docs_plain(hits)
    return json.dumps({"indexed_chunks": len(chunks), "answers": answers}, ensure_ascii=False)


KNOWLEDGE_SCHEMA = {
    "name": "knowledge",
    "description": (
        "Apne knowledge store (local faiss vector db) me text add karo, search karo, "
        "delete ya clear karo. add: texts (+optional metadata); search: query (+k, "
        "threshold, filter); delete: ids (search ke results se); clear: sab hatao."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "action": {"type": "string", "enum": ["add", "search", "delete", "clear"]},
            "texts": {"type": "array", "items": {"type": "string"}},
            "query": {"type": "string"},
            "k": {"type": "integer", "maximum": 20},
            "threshold": {"type": "number"},
            "filter": {"type": "string"},
            "metadata": {"type": "object"},
            "ids": {"type": "array", "items": {"type": "string"}},
        },
        "required": ["action"],
    },
}

DOCUMENT_QUERY_SCHEMA = {
    "name": "document_query",
    "description": (
        "Local document (txt/md/pdf) parse karke chunks me vector db me index karo aur "
        "questions ke top matching chunks wapas lao (retrieval QA, LLM ke bina). "
        "path: file ka local path ya file:// uri; questions: sawalon ki list."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "path": {"type": "string"},
            "questions": {"type": "array", "items": {"type": "string"}},
            "k": {"type": "integer", "maximum": 10},
        },
        "required": ["path"],
    },
}

registry.register(
    name="knowledge", toolset="knowledge", schema=KNOWLEDGE_SCHEMA,
    handler=_knowledge_handler, is_async=True, emoji="🧠")

registry.register(
    name="document_query", toolset="knowledge", schema=DOCUMENT_QUERY_SCHEMA,
    handler=_document_query_handler, is_async=True, emoji="📄")
