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

        brain = Brain()
        brain._agents[1] = StubAgent()  # real _agent_for path intact; cache lookup drives the core reply
        self.assertEqual(brain.reply(Message(chat_id=1, user_id=1, text="kaise ho")), "theek hoon")

    def test_agent_start_failure_falls_back(self):
        def raise_no_keys(self, chat_id):
            raise RuntimeError("NVIDIA_API_KEYS missing")

        with patch.object(Brain, "_agent_for", raise_no_keys), \
             patch("max.providers.nvidia.chat", side_effect=RuntimeError("x")):
            reply = Brain().reply(Message(chat_id=1, user_id=1, text="hello world"))
        self.assertIn("LLM down", reply)

    def test_agent_turn_failure_falls_back(self):
        class DeadAgent:
            def run_conversation(self, text):
                raise RuntimeError("provider blew up")

        brain = Brain()
        brain._agents[1] = DeadAgent()
        with patch("max.providers.nvidia.chat", side_effect=RuntimeError("x")):
            reply = brain.reply(Message(chat_id=1, user_id=1, text="hello world"))
        self.assertIn("LLM down", reply)

    def test_provider_failure_falls_back(self):
        brain = Brain()
        brain._agents[1] = object()  # force the fallback path directly; the stub agent's chat is patched
        with patch("max.providers.nvidia.chat", side_effect=RuntimeError("x")):
            reply = brain.reply(Message(chat_id=1, user_id=1, text="hello world"))
        self.assertIn("LLM down", reply)


if __name__ == "__main__":
    unittest.main()
