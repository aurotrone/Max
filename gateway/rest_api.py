"""Max external REST API: token-authenticated HTTP layer over the agent's conversation loop.

BACKLOG round-11 deliverable ("REST API gateway ke upar HTTP layer auth token ke saath").
Endpoints:

* ``GET  /health``  — liveness, no token needed.
* ``GET  /status``  — agent info; token required.
* ``POST /message`` — one conversation turn through ``AIAgent.run_conversation``; token required.

Auth follows the external-API pattern from the sources (agent-zero ``helpers/api.py``):
one shared token, sent as ``X-API-KEY`` or ``Authorization: Bearer <token>``. The token
comes from ``MAX_REST_TOKEN``; when it is unset the protected endpoints answer ``503
API disabled`` instead of serving unauthenticated traffic. The listener binds loopback
by default (same posture as the gateway's internal listener); set ``MAX_REST_HOST``
to expose it deliberately.

Run: ``python -m gateway.rest_api`` (env ``MAX_REST_HOST`` / ``MAX_REST_PORT``, default
``127.0.0.1:8790``).
"""
from __future__ import annotations

import os
import threading
import time
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse

REST_HOST = os.environ.get("MAX_REST_HOST", "127.0.0.1")
REST_PORT = int(os.environ.get("MAX_REST_PORT", "8790"))

def _app_version() -> str:
    """The product version, lazily from the shared provenance resolver (same as the web server)."""
    from max_cli.version_info import get_version_info

    return get_version_info().base_version


PRODUCT_NAME = "Max Agent"
app = FastAPI(title=f"{PRODUCT_NAME} REST API", version=_app_version())

_START_MONOTONIC = time.monotonic()

# --- agent (lazy, one instance) -------------------------------------------------

_AGENT_LOCK = threading.Lock()
_AGENT: Any = None


def _get_rest_token() -> str | None:
    """The shared API token, read per request so tests and reloads see the current value."""
    return os.environ.get("MAX_REST_TOKEN") or None


def _authorized(request: Request) -> bool:
    token = _get_rest_token()
    if not token:
        return False
    api_key = request.headers.get("X-API-KEY")
    if api_key == token:
        return True
    auth = request.headers.get("Authorization") or ""
    return auth.startswith("Bearer ") and auth[len("Bearer "):] == token


def _require_token(request: Request) -> None:
    if not _get_rest_token():
        raise HTTPException(status_code=503, detail="API disabled: MAX_REST_TOKEN not set")
    if not _authorized(request):
        # 401 without a body echo: the token never comes back over the wire.
        raise HTTPException(status_code=401, detail="Unauthorized")


def get_agent() -> Any:
    """The shared agent, built on first use so startup stays key-free."""
    global _AGENT
    with _AGENT_LOCK:
        if _AGENT is None:
            from run_agent import AIAgent

            _AGENT = AIAgent(
                base_url=os.environ.get("MAX_BASE_URL") or None,
                model=os.environ.get("MAX_REST_MODEL") or None,
                api_key=os.environ.get("MAX_API_KEY") or None,
                platform="rest_api",
            )
        return _AGENT


# --- routes ---------------------------------------------------------------------


@app.get("/health")
def health() -> dict[str, Any]:
    """Liveness: no token, no agent init."""
    return {
        "name": PRODUCT_NAME,
        "version": _app_version(),
        "status": "ok",
        "uptime_seconds": round(time.monotonic() - _START_MONOTONIC, 3),
        "agent_ready": _AGENT is not None,
    }


@app.get("/status")
def status(request: Request) -> dict[str, Any]:
    _require_token(request)
    agent = get_agent()
    model = getattr(agent, "model", None)
    return {
        "name": PRODUCT_NAME,
        "version": _app_version(),
        "model": model,
        "agent_ready": True,
        "platform": "rest_api",
    }


@app.post("/message")
async def message(request: Request) -> JSONResponse:
    """One turn: the request body is ``{"message": "..."}`` (optionally ``conversation_id``,
    ``max_turns``); the response carries the loop's own result fields."""
    _require_token(request)
    try:
        body = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Body must be JSON")
    text = (body or {}).get("message")
    if not isinstance(text, str) or not text.strip():
        raise HTTPException(status_code=400, detail="'message' must be a non-empty string")
    agent = get_agent()
    result = agent.run_conversation(text)
    if not isinstance(result, dict):
        result = {"final_response": str(result)}
    payload = {
        key: result[key]
        for key in ("final_response", "completed", "api_calls", "session_id")
        if key in result
    }
    payload.setdefault("final_response", None)
    return JSONResponse(payload)


# --- gateway listener mount -------------------------------------------------------

# The prefix the gateway listener serves the REST API under (run_api routes it here before
# the dashboard app). Path is stripped, so the served routes stay the ones above.
REST_API_PREFIX = "/api/v1"


async def asgi_dispatch(scope: dict, receive: Any, send: Any, prefix: str = REST_API_PREFIX) -> None:
    """Serve one ASGI scope on this app with *prefix* stripped from the path.

    Mount helper for the gateway listener: its own ASGI graph calls this for HTTP requests
    under ``REST_API_PREFIX`` instead of handing them to the dashboard app. WebSocket and
    lifespan scopes never arrive here (the listener routes HTTP only).
    """
    if scope["type"] != "http" or not scope.get("path", "").startswith(prefix):
        await send({"type": "http.response.start", "status": 404, "headers": []})
        await send({"type": "http.response.body", "body": b""})
        return
    inner = dict(scope)
    stripped = scope["path"][len(prefix):] or "/"
    inner["path"] = stripped
    inner["root_path"] = scope.get("root_path", "") + prefix
    await app(inner, receive, send)


def main() -> None:
    """Serve the REST API (``python -m gateway.rest_api``)."""
    import uvicorn

    uvicorn.run(app, host=REST_HOST, port=REST_PORT, log_level="info")


if __name__ == "__main__":
    main()
