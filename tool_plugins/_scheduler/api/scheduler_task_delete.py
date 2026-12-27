from helpers.task_scheduler import TaskScheduler, TaskState
from helpers.localization import Localization
from helpers.tool import Tool, Response

try:
    from agent import AgentContext
except ImportError:  # Max core me AgentContext abhi nahi (r10 orchestrator round)
    AgentContext = None


class SchedulerTaskDelete(Tool):
    """hermes ApiHandler tha; Max me bridge se registry tool ke roop me wire hota hai
    (webui HTTP layer r13 REST API round me aayegi)."""

    async def execute(self, **kwargs):
        result = await self.process({"task_id": kwargs.get("task_id", ""),
                                    "timezone": kwargs.get("timezone")})
        if result.get("error"):
            return Response(message=result["error"], break_loop=False)
        return Response(message=result.get("message", "Task deleted"), break_loop=False)

    async def process(self, input: dict, request: dict | None = None) -> dict:
        """
        Delete a task from the scheduler by ID
        """
        # Get timezone from input (do not set if not provided, we then rely on poll() to set it)
        if timezone := input.get("timezone", None):
            Localization.get().set_timezone(timezone)

        scheduler = TaskScheduler.get()
        await scheduler.reload()

        # Get task ID from input
        task_id: str = input.get("task_id", "")

        if not task_id:
            return {"error": "Missing required field: task_id"}

        # Check if the task exists first
        task = scheduler.get_task_by_uuid(task_id)
        if not task:
            return {"error": f"Task with ID {task_id} not found"}

        # Max me per-task dedicated contexts abhi nahi (r10 orchestrator round);
        # running-task cancel + remove yahi karta hai.
        context = None

        # If the task is running, update its state to IDLE first
        if task.state == TaskState.RUNNING:
            scheduler.cancel_running_task(task_id, terminate_thread=True)
            if context:
                context.reset()
            # Update the state to IDLE so any ongoing processes know to terminate
            await scheduler.update_task(task_id, state=TaskState.IDLE)
            # Force a save to ensure the state change is persisted
            await scheduler.save()

        if context is not None and getattr(context, "id", "") == task.uuid and AgentContext is not None:
            AgentContext.remove(context.id)

        # Remove the task
        await scheduler.remove_task_by_uuid(task_id)

        return {"success": True, "message": f"Task {task_id} deleted successfully"}
