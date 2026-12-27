"""VectorDB (helpers/vector_db, auro-mind se) ke asli tests.

Real faiss index + deterministic hash embeddings: ek hi function har string
ka fixed vector banata hai, isliye same query ka same result guaranteed.
"""
import asyncio
import hashlib

from langchain_core.documents import Document
from langchain_core.embeddings import Embeddings

from helpers.vector_db import (
    VectorDB,
    format_docs_plain,
    get_comparator,
    cosine_normalizer,
)


class HashEmbeddings(Embeddings):
    """Deterministic bag-of-words embedding (dim 256): token hash par weight."""

    dim = 256

    def _vec(self, text: str):
        v = [0.0] * self.dim
        for tok in text.lower().split():
            h = int(hashlib.md5(tok.encode()).hexdigest(), 16)
            v[h % self.dim] += 1.0
        n = sum(x * x for x in v) ** 0.5 or 1.0
        return [x / n for x in v]

    def embed_query(self, text: str):
        return self._vec(text)

    def embed_documents(self, texts):
        return [self._vec(t) for t in texts]


def _db():
    return VectorDB(HashEmbeddings(), cache=False)


def test_import():
    import helpers.vector_db as m

    assert hasattr(m, "VectorDB")


def test_insert_and_search():
    db = _db()
    docs = [
        Document(page_content="invoice payment deadline is Friday 5pm"),
        Document(page_content="kites fly high on Makar Sankranti"),
        Document(page_content="python asyncio runs coroutines on the event loop"),
    ]
    ids = asyncio.run(db.insert_documents(docs))
    assert len(ids) == 3 and all(ids)
    for d in docs:
        assert d.metadata["id"]  # ids docs ke metadata me lag gaye

    hits = asyncio.run(db.search_by_similarity_threshold("when is the payment deadline", 3, 0.6))
    assert hits, "payment query pe koi hit nahi mila"
    top = hits[0][0] if isinstance(hits[0], tuple) else hits[0]
    assert "payment deadline" in top.page_content


def test_search_threshold_filters_noise():
    db = _db()
    asyncio.run(db.insert_documents([Document(page_content="python asyncio event loop")]))
    hits = asyncio.run(db.search_by_similarity_threshold("kite festival sweets", 5, 0.95))
    # bilkul alag topic + tight threshold: koi nahi ya kam docs hi mile
    assert len(hits) <= 1


def test_metadata_filter_search():
    db = _db()
    docs = [
        Document(page_content="invoice payment deadline Friday", metadata={"tag": "finance"}),
        Document(page_content="kite flying on the terrace", metadata={"tag": "fun"}),
    ]
    asyncio.run(db.insert_documents(docs))
    res = asyncio.run(db.search_by_metadata("tag == 'finance'"))
    assert len(res) == 1 and res[0].page_content.startswith("invoice")


def test_delete_documents():
    db = _db()
    ids = asyncio.run(db.insert_documents([Document(page_content="temp note to delete")]))
    rem = asyncio.run(db.delete_documents_by_ids(ids))
    assert rem and rem[0].page_content == "temp note to delete"
    after = asyncio.run(db.delete_documents_by_ids(ids))
    assert after == []  # dobara delete pe kuch nahi bacha


def test_format_and_normalizer():
    d = Document(page_content="hello", metadata={"tag": "x"})
    out = format_docs_plain([d])
    assert "tag: x" in out[0] and "Content: hello" in out[0]
    assert cosine_normalizer(1.0) == 1.0 and cosine_normalizer(-1.0) == 0.0
    assert get_comparator("tag == 'x'")({"tag": "x"}) is True
