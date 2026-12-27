"""Per-chat durable memory: JSONL on disk under ~/.max/memory/.

Har chat ki poori baat-cheet yahan save rehti hai, restart ke baad bhi.
"""
from __future__ import annotations

import json
import os
from pathlib import Path

BASE = Path(os.environ.get("MAX_HOME", str(Path.home() / ".max"))) / "memory"


def _file(chat_id: int, path=None) -> Path:
    if path:
        return Path(path)
    BASE.mkdir(parents=True, exist_ok=True)
    return BASE / f"{chat_id}.jsonl"


def remember(chat_id: int, role: str, text: str, path=None) -> None:
    entry = {"role": role, "text": text, "ts": int(__import__("time").time())}
    with _file(chat_id, path).open("a", encoding="utf-8") as fh:
        fh.write(json.dumps(entry, ensure_ascii=False) + "\n")


def history(chat_id: int, limit: int = 12, path=None) -> list[dict]:
    f = _file(chat_id, path)
    if not f.exists():
        return []
    rows = [json.loads(line) for line in f.read_text(encoding="utf-8").splitlines() if line.strip()]
    return [{"role": r["role"], "content": r["text"]} for r in rows[-limit:]]


def clear(chat_id: int, path=None) -> None:
    f = _file(chat_id, path)
    if f.exists():
        f.write_text("", encoding="utf-8")
