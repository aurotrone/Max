"""NVIDIA NIM chat provider: OpenAI-compatible endpoint with key rotation."""
from __future__ import annotations

import json
import urllib.error
import urllib.request

from max.config import get

ENDPOINT = "https://integrate.api.nvidia.com/v1/chat/completions"
DEFAULT_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b"
DEFAULT_MAX_TOKENS = 2048  # reasoning models eat the budget; content can come up empty at 1024


def keys(path=None) -> list[str]:
    raw = get("NVIDIA_API_KEYS", path=path) or ""
    found = [k.strip() for k in raw.split(",") if k.strip()]
    one = (get("NVIDIA_API_KEY", path=path) or "").strip()
    if one and one not in found:
        found.append(one)
    return found


def chat(messages: list[dict], model: str | None = None, temperature: float = 0.6,
         max_tokens: int = DEFAULT_MAX_TOKENS, timeout: int = 120, path=None) -> str:
    ks = keys(path)
    if not ks:
        raise RuntimeError("NVIDIA_API_KEYS missing (set them in ~/.max/env)")
    payload = {
        "model": model or get("MAX_MODEL", DEFAULT_MODEL, path),
        "messages": messages,
        "temperature": temperature,
        "max_tokens": max_tokens,
    }
    last: Exception | None = None
    for key in ks:
        body = json.dumps(payload).encode()
        req = urllib.request.Request(ENDPOINT, data=body, headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {key}",
        })
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode())
            msg = data["choices"][0]["message"]
            content = msg.get("content") or msg.get("reasoning_content") or msg.get("reasoning") or ""
            return content
        except urllib.error.HTTPError as exc:
            last = exc
            if exc.code in (401, 403, 429):
                continue  # rotate to the next key
            raise
    raise RuntimeError(f"all {len(ks)} NVIDIA keys failed, last HTTP {getattr(last, 'code', '?')}")
