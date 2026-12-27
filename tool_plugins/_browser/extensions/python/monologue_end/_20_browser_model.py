from helpers.extension import Extension
from tool_plugins.plugins_browser.helpers.config import clear_browser_model


class BrowserModelCleanup(Extension):
    def execute(self, **kwargs):
        if self.agent:
            clear_browser_model(self.agent)
