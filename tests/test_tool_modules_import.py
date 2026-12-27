"""Har tool module import ho jaye — chhupe hude dependencies pakadne ke liye.

tools/ ke saare .py modules import honge (asli importlib se). Jo module import
fail ho, test fail: ya wo dependency declare nahi hui (pyproject), ya module
khud toota hai. Silent "optional" imports yahan pakde jayenge.
"""
import importlib
import pathlib

import pytest

TOOLS_DIR = pathlib.Path(__file__).resolve().parent.parent / "tools"


def _tool_module_names():
    names = []
    for path in sorted(TOOLS_DIR.glob("*.py")):
        if path.stem == "__init__":
            continue
        names.append(f"tools.{path.stem}")
    return names


@pytest.mark.parametrize("module_name", _tool_module_names())
def test_tool_module_imports(module_name):
    importlib.import_module(module_name)
