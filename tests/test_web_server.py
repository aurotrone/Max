"""Behavior tests: the dashboard web app imports, serves and reports its own build."""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient


@pytest.fixture(scope="module")
def web_client():
    import max_cli.web_server as ws
    with TestClient(ws.app, raise_server_exceptions=False) as client:
        yield ws, client


def test_web_server_imports_with_app(web_client):
    ws, _ = web_client
    assert hasattr(ws, "app")
    assert len(ws.app.routes) > 100


def test_web_server_serves_api_health(web_client):
    _, client = web_client
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body["ok"] is True
    commit = body["commit"]
    assert commit and all(c in "0123456789abcdef" for c in commit)


def test_web_server_serves_docs(web_client):
    _, client = web_client
    r = client.get("/docs")
    assert r.status_code == 200


def test_web_server_api_route_count(web_client):
    ws, _ = web_client
    api_paths = {getattr(rt, "path", "") for rt in ws.app.routes}
    api_paths.discard("")
    api_paths = {p for p in api_paths if p.startswith("/api/")}
    assert len(api_paths) > 300
