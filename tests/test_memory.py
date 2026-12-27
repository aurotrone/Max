import unittest

from max.core import memory
from max.core.brain import Brain, Message
from max.core import tools


class MemoryTests(unittest.TestCase):
    def test_roundtrip_and_limit(self):
        memory.clear(77, path="/tmp/m77.jsonl")
        for i in range(5):
            memory.remember(77, "user", f"msg{i}", path="/tmp/m77.jsonl")
        got = memory.history(77, limit=3, path="/tmp/m77.jsonl")
        self.assertEqual([g["content"] for g in got], ["msg2", "msg3", "msg4"])
        self.assertEqual(got[0]["role"], "user")

    def test_clear(self):
        memory.remember(78, "user", "hi", path="/tmp/m78.jsonl")
        memory.clear(78, path="/tmp/m78.jsonl")
        self.assertEqual(memory.history(78, path="/tmp/m78.jsonl"), [])


class ToolTests(unittest.TestCase):
    def test_register_run_catalog(self):
        tools.register("echo", lambda *a: " ".join(str(x) for x in a), "echoes back")
        self.assertEqual(tools.run("echo", "hi"), "hi")
        self.assertTrue(any("echo" in line for line in tools.catalog()))

    def test_brain_forget(self):
        memory.remember(79, "user", "x", path="/tmp/m79.jsonl")
        reply = Brain().reply(Message(chat_id=79, user_id=1, text="/forget"))
        self.assertIn("clear", reply)
        self.assertEqual(memory.history(79, path="/tmp/m79.jsonl"), [])


if __name__ == "__main__":
    unittest.main()
