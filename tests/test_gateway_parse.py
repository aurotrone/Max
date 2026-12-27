import unittest

from max.core.brain import Brain, Message
from max.gateway.telegram import parse_update


class GatewayTests(unittest.TestCase):
    def test_parse_update_message(self):
        update = {
            "update_id": 1,
            "message": {
                "message_id": 10,
                "from": {"id": 42, "first_name": "Aarav"},
                "chat": {"id": 42},
                "text": "kya haal hai",
            },
        }
        message = parse_update(update)
        self.assertIsNotNone(message)
        self.assertEqual(message.text, "kya haal hai")
        self.assertEqual(message.chat_id, 42)

    def test_parse_ignores_non_text(self):
        self.assertIsNone(parse_update({"update_id": 2, "message": {"message_id": 11, "chat": {"id": 1}}}))

    def test_brain_greets_start(self):
        reply = Brain().reply(Message(chat_id=1, user_id=1, text="/start"))
        self.assertIn("online", reply.lower())


if __name__ == "__main__":
    unittest.main()
