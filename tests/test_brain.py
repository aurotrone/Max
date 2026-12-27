import unittest
from unittest.mock import patch

from max.core.brain import Brain, Message


class BrainTests(unittest.TestCase):
    def test_empty_text(self):
        self.assertIn("text bhejo", Brain().reply(Message(chat_id=1, user_id=1, text="")))

    def test_start(self):
        self.assertIn("online", Brain().reply(Message(chat_id=1, user_id=1, text="/start")).lower())

    def test_core_reply_used(self):
        class StubAgent:
            def run_conversation(self, text):
                return {"final_response": "theek hoon"}

        with patch.object(Brain, "_agent_for", return_value=StubAgent()):
            self.assertEqual(
                Brain().reply(Message(chat_id=1, user_id=1, text="kaise ho")),
                "theek hoon",
            )

    def test_provider_failure_falls_back(self):
        with patch("max.providers.nvidia.chat", side_effect=RuntimeError("x")):
            reply = Brain().reply(Message(chat_id=1, user_id=1, text="hello world"))
            self.assertIn("LLM down", reply)


if __name__ == "__main__":
    unittest.main()
