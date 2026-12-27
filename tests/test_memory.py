import pathlib
import tempfile
import unittest

from max.core import memory, tools
from max.core.brain import Brain, Message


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
    def setUp(self):
        self._tmp = tempfile.mkdtemp()
        self._old_base = memory.BASE
        memory.BASE = pathlib.Path(self._tmp)
        tools.register("echo", lambda *a: " ".join(str(x) for x in a), "echoes back")

    def tearDown(self):
        memory.BASE = self._old_base

    def test_register_run_catalog(self):
        self.assertEqual(tools.run("echo", "hi"), "hi")
        self.assertTrue(any("echo" in line for line in tools.catalog()))

    def test_brain_forget(self):
        memory.remember(79, "user", "x")
        reply = Brain().reply(Message(chat_id=79, user_id=1, text="/forget"))
        self.assertIn("clear", reply)
        self.assertEqual(memory.history(79), [])

    def test_brain_help_lists_tools(self):
        self.assertIn("/echo", Brain().reply(Message(chat_id=80, user_id=1, text="/help")))


if __name__ == "__main__":
    unittest.main()
