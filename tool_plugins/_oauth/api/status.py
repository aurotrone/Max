from __future__ import annotations

from helpers.api import ApiHandler, Request
from tool_plugins.plugins_oauth.helpers.route_bootstrap import is_installed
from tool_plugins.plugins_oauth.helpers.providers import provider_registry
from tool_plugins.plugins_oauth.helpers.summary import build_oauth_status_summary


class Status(ApiHandler):
    async def process(self, input: dict, request: Request) -> dict:
        del input, request
        return build_oauth_status_summary(
            provider_registry=provider_registry,
            routes_installed=is_installed,
        )
