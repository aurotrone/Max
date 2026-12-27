from helpers.extension import Extension
from tool_plugins.plugins_context_window.helpers.usage import record_prompt


class RecordSystemToolsUsage(Extension):
    def execute(self, data: dict | None = None, **kwargs):
        record_prompt(self.agent, "system_tools", (data or {}).get("result"))
