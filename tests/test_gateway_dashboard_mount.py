"""Behavior tests: the gateway's dashboard mount imports, binds and serves the web app."""
from __future__ import annotations

import asyncio
import json
import types

import pytest


@pytest.fixture()
def mount():
    import gateway.run_api as run_api

    runner = types.SimpleNamespace(session_authority=None)
    state = types.SimpleNamespace(
        bound_host="127.0.0.1", bound_port=8790, auth_required=False,
        loopback_companion=None, trusted_public_hosts=(),
        gateway_runner=runner, session_authority=None, webapp=None)
    mount = run_api.GatewayDashboardMount(runner, state)
    yield mount
    asyncio.run(mount.close())


def test_mount_imports_dashboard(mount):
    web = asyncio.run(mount.ensure())
    assert web.app is not None
    assert len(web.app.routes) > 100
    assert mount.loaded is True


def test_mount_binds_listener_state(mount):
    web = asyncio.run(mount.ensure())
    assert web.app.state.gateway_runner is mount.runner
    assert web.app.state.bound_host == "127.0.0.1"


def test_mount_serves_http_health(mount):
    web = asyncio.run(mount.ensure())

    sent = []

    async def receive():
        return {"type": "http.disconnect"}

    async def send(message):
        sent.append(message)

    scope = {"type": "http", "method": "GET", "path": "/api/health",
             "root_path": "", "raw_path": b"/api/health", "query_string": b"",
             "headers": [(b"host", b"localhost")]}
    asyncio.run(mount(scope, receive, send))
    status = next(m["status"] for m in sent if m["type"] == "http.response.start")
    body = b"".join(m.get("body", b"") for m in sent if m["type"] == "http.response.body")
    assert status == 200
    assert json.loads(body)["ok"] is True


def test_mount_serves_rest_prefix_too(mount):
    """The listener's runtime API routes /api/v1 to the REST app before the dashboard."""
    import gateway.run_api as run_api

    web = asyncio.run(mount.ensure())
    api = run_api.GatewayRuntimeAPI(web.app, mount.runner, mount)
    sent = []

    async def receive():
        return {"type": "http.disconnect"}

    async def send(message):
        sent.append(message)

    scope = {"type": "http", "method": "GET", "path": "/api/v1/health",
             "root_path": "", "raw_path": b"/api/v1/health", "query_string": b"",
             "headers": []}
    asyncio.run(api(scope, receive, send))
    status = next(m["status"] for m in sent if m["type"] == "http.response.start")
    body = b"".join(m.get("body", b"") for m in sent if m["type"] == "http.response.body")
    assert status == 200
    assert json.loads(body)["status"] == "ok"
