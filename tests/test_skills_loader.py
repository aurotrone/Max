"""Skills loader (hermes se): bundled sync + scan + payload load — real bundled skills ke saath."""
import os
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent


def _run_in_fresh_home(tmp_home: Path, code: str) -> str:
    """Loader ko ek fresh MAX_HOME ke saath chalao: MAX_HOME env par sync+scan asli chale."""
    env = dict(os.environ)
    env["MAX_HOME"] = str(tmp_home)
    env["MAX_BUNDLED_SKILLS"] = str(REPO / "skills")
    out = subprocess.run([sys.executable, "-c", code], env=env, capture_output=True, text=True, timeout=300)
    assert out.returncode == 0, f"subprocess fail:\n{out.stdout}\n{out.stderr}"
    return out.stdout


def test_sync_seeds_bundled_and_scan_finds_them(tmp_path):
    code = (
        "from tools.skills_sync import sync_skills\n"
        "res = sync_skills(quiet=True)\n"
        "print('COPIED:', len(res['copied']), 'UPDATED:', len(res['updated']))\n"
        "assert len(res['copied']) >= 15, f'sirf {len(res[\"copied\"])} seed hui'\n"
        "from agent.skill_commands import scan_skill_commands\n"
        "cmds = scan_skill_commands()\n"
        "print('SCANNED:', len(cmds), sorted(cmds)[:6])\n"
        "assert len(cmds) >= 15, f'scan ne sirf {len(cmds)} diye'\n"
        "assert any('build-skill' in k for k in cmds), sorted(cmds)[:10]\n"
    )
    _run_in_fresh_home(tmp_path, code)


def test_load_skill_payload_reads_real_skill(tmp_path):
    code = (
        "from tools.skills_sync import sync_skills\n"
        "sync_skills(quiet=True)\n"
        "from agent.skill_commands import _load_skill_payload\n"
        "res = _load_skill_payload('build-skill')\n"
        "assert res is not None, 'build-skill load nahi hui'\n"
        "payload, skill_dir, name = res\n"
        "assert payload.get('success'), payload\n"
        "assert skill_dir is not None and (skill_dir / 'SKILL.md').exists(), skill_dir\n"
        "print('LOADED:', name, '| desc:', str(payload.get('description'))[:60])\n"
    )
    _run_in_fresh_home(tmp_path, code)


def test_load_missing_skill_returns_none(tmp_path):
    code = (
        "from tools.skills_sync import sync_skills\n"
        "sync_skills(quiet=True)\n"
        "from agent.skill_commands import _load_skill_payload\n"
        "assert _load_skill_payload('koi-aisi-skill-jahan-nahi') is None\n"
        "print('missing skill -> None OK')\n"
    )
    _run_in_fresh_home(tmp_path, code)


BATCH1 = ["1password", "aurohub", "bear-notes", "blogwatcher", "blucli", "camsnap",
          "coding-agent", "control-ui", "create-blobster"]


def test_batch1_skills_load_through_loader(tmp_path):
    """Round 8 batch 1: node_stack se aaye 9 skills loader se asli load honi chahiye."""
    code = (
        "from tools.skills_sync import sync_skills\n"
        "sync_skills(quiet=True)\n"
        "from agent.skill_commands import _load_skill_payload\n"
        "names = " + repr(BATCH1) + "\n"
        "for name in names:\n"
        "    res = _load_skill_payload(name)\n"
        "    assert res is not None, f'{name} load nahi hui'\n"
        "    payload, skill_dir, display = res\n"
        "    assert payload.get('success'), f'{name}: {payload}'\n"
        "    assert skill_dir is not None and (skill_dir / 'SKILL.md').exists(), f'{name}: dir missing'\n"
        "    assert payload.get('content'), f'{name}: content khali'\n"
        "print('BATCH1 LOADED:', ', '.join(names))\n"
    )
    _run_in_fresh_home(tmp_path, code)


BATCH2 = ["create-template", "creative-project", "diagram-maker", "eightctl", "gemini",
          "gh-issues", "gifgrep", "github", "gog"]


def test_batch2_skills_load_through_loader(tmp_path):
    """Round 9 batch 2: node_stack se aaye 9 skills loader se asli load honi chahiye."""
    code = (
        "from tools.skills_sync import sync_skills\n"
        "sync_skills(quiet=True)\n"
        "from agent.skill_commands import _load_skill_payload\n"
        "names = " + repr(BATCH2) + "\n"
        "for name in names:\n"
        "    res = _load_skill_payload(name)\n"
        "    assert res is not None, f'{name} load nahi hui'\n"
        "    payload, skill_dir, display = res\n"
        "    assert payload.get('success'), f'{name}: {payload}'\n"
        "    assert skill_dir is not None and (skill_dir / 'SKILL.md').exists(), f'{name}: dir missing'\n"
        "    assert payload.get('content'), f'{name}: content khali'\n"
        "print('BATCH2 LOADED:', ', '.join(names))\n"
    )
    _run_in_fresh_home(tmp_path, code)
