from helpers.extension import Extension
from tool_plugins.plugins_context_window.helpers.usage import record_prompt


class RecordSkillsUsage(Extension):
    def execute(self, data: dict | None = None, **kwargs):
        record_prompt(self.agent, "skills", (data or {}).get("result"))
