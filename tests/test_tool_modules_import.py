"""Har tool module import ho jaye — chhupe hue dependencies pakadne ke liye.

tools/ ke saare .py modules RECURSIVE import honge (asli importlib se),
subpackages shamil. Jo module import fail ho, test fail: ya wo dependency
declare nahi hui (pyproject), ya module khud toota hai. Silent "optional"
imports yahan pakde jayenge. Behavior tests alag files me hain (test_brain,
test_knowledge_tools, test_vector_db, ...); ye file SIRF import guard hai.
"""
import importlib
import pathlib

import pytest

TOOLS_DIR = pathlib.Path(__file__).resolve().parent.parent / "tools"


def _tool_module_names():
    names = []
    for path in sorted(TOOLS_DIR.rglob("*.py")):
        if path.name == "__init__.py":
            continue
        if "__pycache__" in path.parts:
            continue
        rel = path.relative_to(TOOLS_DIR.parent)
        module = ".".join(rel.with_suffix("").parts)
        names.append(module)
    return names


@pytest.mark.parametrize("module_name", _tool_module_names())
def test_tool_module_imports(module_name):
    importlib.import_module(module_name)
