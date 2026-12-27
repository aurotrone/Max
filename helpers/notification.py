"""Notification surface: hermes ke notification types/priorities ka Max core sink.

Round 7 me engine-glue notification layer hataya tha; notify_user tool ko iska
enum + manager surface chahiye, to yahan minimal version hai: notifications
real list me aate hain aur log sink par jaate hain (webui toast layer r13
REST API round me aayega)."""
from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum

logger = logging.getLogger("max.notify")


class NotificationType(str, Enum):
    INFO = "info"
    WARNING = "warning"
    ERROR = "error"
    SUCCESS = "success"


class NotificationPriority(int, Enum):
    NORMAL = 10
    HIGH = 20


@dataclass
class Notification:
    message: str
    title: str = ""
    detail: str = ""
    type: NotificationType = NotificationType.INFO
    priority: NotificationPriority = NotificationPriority.NORMAL
    display_time: int = 15
    created_at: str = field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat())


class NotificationManager:
    """Notifications ko real list me rakhta hai aur log sink par jaata hai."""

    def __init__(self) -> None:
        self.notifications: list[Notification] = []

    def add_notification(self, message: str, title: str = "", detail: str = "",
                         type: NotificationType = NotificationType.INFO,
                         priority: NotificationPriority = NotificationPriority.NORMAL,
                         display_time: int = 15) -> Notification:
        note = Notification(message=message, title=title, detail=detail,
                            type=type, priority=priority, display_time=display_time)
        self.notifications.append(note)
        logger.info("[%s/%s] %s%s", type.value, priority.name, title or "Notification",
                    f": {message}" if message else "")
        return note


_manager = NotificationManager()


def get_notification_manager() -> NotificationManager:
    return _manager
