from helpers.extension import Extension
from tool_plugins.plugins_a0_connector.helpers.file_browser import Provider


class HostFolders(Extension):
    def execute(self, providers, **kwargs):
        providers[Provider.id] = Provider()
