"""Document_query (kun-zero se) ke asli tests: parser + chunking."""
import pathlib

from tool_plugins._document_query.helpers.document_query import (
    DocumentQueryStore,
)
from tool_plugins._document_query.helpers.fetch import FetchedDocument
from tool_plugins._document_query.helpers.parsers import get_parsers_for_mimetype


def _long_text() -> str:
    base = "Max ka document query engine documents ko chunks me todta hai aur vector db me index karta hai. "
    return base * 40  # ~2000+ chars


def test_parsers_registry():
    parsers = get_parsers_for_mimetype("text/plain")
    assert parsers, "text/plain ke liye koi parser nahi mila"
    assert any(type(p).__name__ == "TextParser" for p in parsers)


def test_text_parser_real_file():
    p = pathlib.Path("/tmp/max_dq_test.txt")
    p.write_text(_long_text(), encoding="utf-8")
    doc = FetchedDocument(
        uri="file:///tmp/max_dq_test.txt",
        scheme="file",
        mimetype="text/plain",
        content=p.read_bytes(),
        charset="utf-8",
    )
    parser = get_parsers_for_mimetype("text/plain")[0]
    text = parser._parse_sync(doc, {})
    assert "vector db me index karta hai" in text


def test_split_text_chunking():
    text = _long_text()
    chunks = DocumentQueryStore._split_text(text, chunk_size=200, chunk_overlap=20)
    assert len(chunks) > 1, "bade text se sirf 1 chunk mila"
    assert all(len(c) <= 220 for c in chunks), "chunk size limit cross hui"
    assert "vector db" in chunks[0]


def test_module_exports():
    import tool_plugins._document_query.helpers.document_query as m

    assert hasattr(m, "DocumentQueryHelper") and hasattr(m, "DocumentQueryStore")
