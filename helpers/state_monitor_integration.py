"""State monitor ka seam: Max core me webui push layer (state_snapshot, ws,
ws_manager) round 7 me hata di gayi thi, wo r13 webui round me aayegi. Tab tak
mark_dirty calls no-op-safe hain: scheduler/memory ka dirty-marking hai yahan
aur asli push webui round me jodunga."""


def _no_state_layer() -> bool:
    try:
        import helpers.state_monitor  # noqa: F401
        return False
    except Exception:  # webui state layer r13 me aayegi
        return True


def mark_dirty_all(reason: str = "") -> None:
    if _no_state_layer():
        return
    from helpers.state_monitor import get_state_monitor
    get_state_monitor().mark_dirty_all(reason=reason)


def mark_dirty_for_context(context_id: str, reason: str = "") -> None:
    if _no_state_layer():
        return
    from helpers.state_monitor import get_state_monitor
    get_state_monitor().mark_dirty_for_context(context_id, reason=reason)
