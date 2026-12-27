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
