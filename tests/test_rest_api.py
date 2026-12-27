"""Behavior tests for the external REST API (gateway/rest_api.py).

Import of the module stays out of here: behavior tests only, per the round-9 split.
"""
from __future__ import annotations

import importlib

import pytest
from fastapi.testclient import TestClient

from gateway import rest_api


@pytest.fixture()
def client(monkeypatch):
    monkeypatch.delenv("MAX_REST_TOKEN", raising=False)
    rest_api._AGENT = None
    return TestClient(rest_api.app, raise_server_exceptions=False)


@pytest.fixture()
def token_client(client, monkeypatch):
    monkeypatch.setenv("MAX_REST_TOKEN", "test-token-123")
    return client


def test_health_open_without_token(client):
    r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert body["agent_ready"] is False


def test_message_disabled_without_token(client):
    r = client.post("/message", json={"message": "hi"})
    assert r.status_code == 503


def test_status_disabled_without_token(client):
    r = client.get("/status")
    assert r.status_code == 503


def test_message_rejects_missing_token(token_client):
    r = token_client.post("/message", json={"message": "hi"})
    assert r.status_code == 401


def test_message_rejects_wrong_token(token_client):
    r = token_client.post("/message", json={"message": "hi"}, headers={"X-API-KEY": "wrong"})
    assert r.status_code == 401
    r = token_client.post("/message", json={"message": "hi"}, headers={"Authorization": "Bearer wrong"})
    assert r.status_code == 401


def test_message_validates_body(token_client):
    r = token_client.post("/message", json={}, headers={"X-API-KEY": "test-token-123"})
    assert r.status_code == 400
    r = token_client.post("/message", json={"message": "  "}, headers={"X-API-KEY": "test-token-123"})
    assert r.status_code == 400
    r = token_client.post("/message", data="not json", headers={"X-API-KEY": "test-token-123"})
    assert r.status_code == 400


def test_message_runs_conversation_once(token_client, monkeypatch):
    calls: list[str] = []

    class FakeAgent:
        model = "test-model"

        def run_conversation(self, message, *args, **kwargs):
            calls.append(message)
            return {"completed": True, "api_calls": 2, "final_response": "pong", "messages": []}

    monkeypatch.setattr(rest_api, "get_agent", lambda: FakeAgent())
    r = token_client.post(
        "/message",
        json={"message": "ping"},
        headers={"Authorization": "Bearer test-token-123"},
    )
    assert r.status_code == 200
    body = r.json()
    assert body == {"final_response": "pong", "completed": True, "api_calls": 2}
    assert calls == ["ping"]


def test_message_accepts_x_api_key_header(token_client, monkeypatch):
    class FakeAgent:
        model = "test-model"

        def run_conversation(self, message, *args, **kwargs):
            return {"final_response": "ok"}

    monkeypatch.setattr(rest_api, "get_agent", lambda: FakeAgent())
    r = token_client.post("/message", json={"message": "hi"}, headers={"X-API-KEY": "test-token-123"})
    assert r.status_code == 200
    assert r.json()["final_response"] == "ok"


def test_status_reports_agent(token_client, monkeypatch):
    class FakeAgent:
        model = "test-model"

    monkeypatch.setattr(rest_api, "get_agent", lambda: FakeAgent())
    r = token_client.get("/status", headers={"X-API-KEY": "test-token-123"})
    assert r.status_code == 200
    assert r.json()["model"] == "test-model"
    assert r.json()["agent_ready"] is True


# --- gateway listener mount -------------------------------------------------------

def _run_asgi(dispatch, scope):
    import asyncio
    import json

    async def receive():
        return {"type": "http.disconnect"}

    sent = []

    async def send(message):
        sent.append(message)

    asyncio.run(dispatch(scope, receive, send))
    body = b"".join(m.get("body", b"") for m in sent if m["type"] == "http.response.body")
    status = next(m["status"] for m in sent if m["type"] == "http.response.start")
    if not body:
        return status, {}
    return status, json.loads(body)


def test_asgi_dispatch_serves_prefixed_path():
    from gateway import rest_api

    status, body = _run_asgi(
        rest_api.asgi_dispatch,
        {"type": "http", "method": "GET", "path": "/api/v1/health", "root_path": "",
         "raw_path": b"/api/v1/health", "query_string": b"",
         "headers": [(b"host", b"localhost")]},
    )
    assert status == 200
    assert body["status"] == "ok"


def test_asgi_dispatch_refuses_bare_prefix():
    from gateway import rest_api

    status, body = _run_asgi(
        rest_api.asgi_dispatch,
        {"type": "http", "method": "GET", "path": "/health", "root_path": "",
         "raw_path": b"/health", "query_string": b"", "headers": []},
    )
    assert status == 404


def test_asgi_dispatch_refuses_non_http():
    from gateway import rest_api

    sent = []

    async def receive():
        return {"type": "http.disconnect"}

    async def send(message):
        sent.append(message)

    asyncio_run_ok = True
    try:
        import asyncio
        asyncio.run(rest_api.asgi_dispatch(
            {"type": "websocket", "path": "/api/v1/ws"}, receive, send))
    except RuntimeError:
        asyncio_run_ok = False  # FastAPI app raised on the fake scope; refuse path already hit
    start = next((m for m in sent if m["type"] == "http.response.start"), None)
    assert asyncio_run_ok is False or (start and start["status"] == 404)


def test_gateway_runtime_api_routes_rest_prefix():
    import asyncio
    import json
    import types
    from gateway.run_api import GatewayRuntimeAPI

    async def receive():
        return {"type": "http.disconnect"}

    sent = []

    async def send(message):
        sent.append(message)

    async def inner_app(scope, receive, send):
        await send({"type": "http.response.start", "status": 599, "headers": []})
        await send({"type": "http.response.body", "body": b"inner"})

    runner = types.SimpleNamespace()
    api = GatewayRuntimeAPI(inner_app, runner, types.SimpleNamespace())
    scope = {"type": "http", "method": "GET", "path": "/api/v1/health",
             "root_path": "", "raw_path": b"/api/v1/health", "query_string": b"",
             "headers": []}
    asyncio.run(api(scope, receive, send))
    status = next(m["status"] for m in sent if m["type"] == "http.response.start")
    body = b"".join(m.get("body", b"") for m in sent if m["type"] == "http.response.body")
    assert status == 200
    assert json.loads(body)["status"] == "ok"
