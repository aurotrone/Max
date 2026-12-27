"""Telegram gateway: stdlib-only long-poll loop for Max.

Env needed in ~/.max/env:
    MAX_BOT_TOKEN   - token from BotFather
    MAX_OWNER_CHAT  - chat id allowed to talk to Max (optional; empty = anyone)
"""
from __future__ import annotations

import json
import time
import urllib.request
from typing import Any

from max.config import get
from max.core.brain import Brain, Message

API = "https://api.telegram.org/bot{token}/{method}"


def api(token: str, method: str, payload: dict[str, Any] | None = None, timeout: int = 35) -> dict:
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(
        API.format(token=token, method=method),
        data=data,
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        body: dict = json.loads(resp.read().decode())
    if not body.get("ok"):
        raise RuntimeError(f"Telegram API {method} failed: {body}")
    return body["result"]


def parse_update(update: dict) -> Message | None:
    msg = update.get("message") or update.get("edited_message")
    if not msg or "text" not in msg:
        return None
    reply = msg.get("reply_to_message") or {}
    return Message(
        chat_id=msg["chat"]["id"],
        user_id=msg.get("from", {}).get("id", 0),
        text=msg["text"],
        reply_to=reply.get("message_id"),
        meta={"name": msg.get("from", {}).get("first_name", "")},
    )


def send(token: str, chat_id: int, text: str, reply_to: int | None = None) -> None:
    api(token, "sendMessage", {"chat_id": chat_id, "text": text, "reply_to_message_id": reply_to})


def run(once: bool = False) -> None:
    token = get("MAX_BOT_TOKEN")
    if not token:
        raise SystemExit("MAX_BOT_TOKEN missing (set it in ~/.max/env)")
    owner = get("MAX_OWNER_CHAT")
    brain = Brain()
    offset = 0
    print("Max gateway: polling Telegram...")
    while True:
        updates = api(token, "getUpdates", {"offset": offset, "timeout": 30}, timeout=35)
        for update in updates:
            offset = max(offset, update["update_id"] + 1)
            message = parse_update(update)
            if not message:
                continue
            if owner and str(message.chat_id) != str(owner):
                send(token, message.chat_id, "Main sirf owner se baat karta hoon.")
                continue
            try:
                api(token, "sendChatAction", {"chat_id": message.chat_id, "action": "typing"}, timeout=10)
            except Exception:
                pass
            send(token, message.chat_id, brain.reply(message), reply_to=message.reply_to)
        if once:
            return


if __name__ == "__main__":
    run(once="--once" in __import__("sys").argv)
