from helpers.extension import Extension
from tool_plugins.plugins_context_window.helpers import usage


class ResetContextUsage(Extension):
    def execute(self, **kwargs):
        usage.reset(self.agent)
