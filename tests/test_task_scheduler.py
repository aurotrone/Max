"""TaskScheduler (kun-zero se) ke asli tests: task model + persistence."""
import asyncio
from datetime import datetime, timedelta, timezone

import helpers.task_scheduler as ts
from helpers.task_scheduler import (
    AdHocTask,
    ScheduledTask,
    SchedulerTaskList,
    TaskPlan,
    TaskSchedule,
    TaskType,
)


def _schedule(**kw):
    base = dict(minute="*", hour="*", day="*", month="*", weekday="*")
    base.update(kw)
    return TaskSchedule(**base)


def test_task_schedule_crontab():
    s = TaskSchedule(minute="0", hour="9", day="*", month="*", weekday="1")
    assert s.to_crontab() == "0 9 * * 1"


def test_scheduled_task_next_run():
    task = ScheduledTask.create(name="daily-report", system_prompt="s", prompt="p", schedule=_schedule())
    nxt = task.get_next_run()
    assert nxt is not None
    assert task.type == TaskType.SCHEDULED
    # anchor purani karke dekho: agla fire slot aa chuka, ab check_schedule hit karna chahiye
    task.schedule_anchor = datetime.now(timezone.utc) - timedelta(seconds=120)
    assert task.check_schedule(frequency_seconds=60.0) is True


def test_task_plan_flow():
    when = datetime(2027, 1, 1, 9, 0)
    plan = TaskPlan.create()
    plan.add_todo(when)
    assert plan.get_next_launch_time() == plan.todo[0]
    plan.set_in_progress(when)
    assert plan.get_next_launch_time() is None
    plan.set_done(when)
    assert plan.in_progress is None
    assert plan.done and plan.done[0].replace(tzinfo=None) == when
    # galat flow pe error
    try:
        plan.set_done(when)
        raise AssertionError("dobara set_done error nahi diya")
    except ValueError:
        pass


def test_scheduler_list_roundtrip(tmp_path):
    path = str(tmp_path / "scheduler.json")
    orig = ts._task_file_path
    ts._task_file_path = lambda: path
    try:
        lst = SchedulerTaskList()
        adhoc = AdHocTask.create(name="one-shot", system_prompt="s", prompt="p", token="tok123")
        sched = ScheduledTask.create(name="cron-task", system_prompt="s", prompt="p", schedule=_schedule())
        asyncio.run(lst.add_task(adhoc))
        asyncio.run(lst.add_task(sched))
        # fresh load se roundtrip
        lst2 = SchedulerTaskList._load(path)
        names = [t.name for t in lst2.tasks]
        assert "one-shot" in names and "cron-task" in names
        by_uuid = lst2.get_task_by_uuid(sched.uuid)
        assert by_uuid is not None and by_uuid.name == "cron-task"
        asyncio.run(lst2.remove_task_by_uuid(adhoc.uuid))
        asyncio.run(lst2.save())
        lst3 = SchedulerTaskList._load(path)
        assert lst3.get_task_by_uuid(adhoc.uuid) is None
    finally:
        ts._task_file_path = orig
