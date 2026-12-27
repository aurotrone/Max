from __future__ import annotations

from helpers.extension import Extension
from tool_plugins.plugins_oauth.helpers.route_bootstrap import install_route_hooks


class OAuthRoutesStartup(Extension):
    def execute(self, **kwargs):
        install_route_hooks()
