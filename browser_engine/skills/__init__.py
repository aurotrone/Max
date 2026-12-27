from typing import TYPE_CHECKING

from browser_engine.skills.browser_engine import skill_text as browser_engine_skill_text

__all__ = ['browser_engine_skill_text']


if not TYPE_CHECKING:  # pyright would accept any name imported from here
	from browser_engine.legacy import removed_names

	__getattr__ = removed_names(__name__)  # a 0.x name raises the removed error naming its 1.0 answer
