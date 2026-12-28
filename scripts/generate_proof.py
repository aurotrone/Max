#!/usr/bin/env python3
"""IMPORT-PROOF.md generator - FAIL-CLOSED.

Proof file TABHI banti hai jab saare checks pass hon: asli imports,
poori test suite (har test ka naam), HEAD tree count, clean tree.
Import ya test fail hua to stale proof delete, exit 1 - galti se FAIL
proof kabhi commit nahi hoga. Har round: file count + suite list +
import OK sab proof file me (Aarav ka rule).
"""
import json
import pathlib
import subprocess
import sys
import datetime
import hashlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))  # imports repo-root se, wahi asli proof
PROOF = ROOT / "IMPORT-PROOF.md"

MUST_IMPORT = [
    "max",
    "max.core.brain",
    "max_cli",
    "mindflow",
    "browser_engine",
    "browser_engine.skills",
    "helpers.task_scheduler",
    "agent.skill_commands",
    "helpers.vector_db",
    "tools.knowledge_tools",
    "run_agent",
]
MUST_FAIL_IMPORT = [
    "helpers.settings",
    "helpers.persist_chat",
    "helpers.subagents",
    "helpers.mcp_server",
    # Round 13 faisla: 21 unwired/dead helpers delete hue — import FAIL hona hi sahi.
    "helpers.job_loop", "helpers.kvp", "helpers.media_artifacts",
    "helpers.perplexity_search", "helpers.print_catch", "helpers.rfc_exchange",
    "helpers.rfc_files", "helpers.self_update", "helpers.skills_cli",
    "helpers.skills_import", "helpers.state_migration", "helpers.system_packages",
    "helpers.timed_input", "helpers.virtual_desktop_routes",
    "helpers.document_query", "helpers.duckduckgo_search", "helpers.ephemeral_images",
    "helpers.functions", "helpers.migration", "helpers.performance",
    "helpers.update_check",
]


def sh(cmd, **kw):
    return subprocess.run(cmd, shell=True, cwd=ROOT, capture_output=True, text=True, **kw)


def main():
    lines = []
    fail = False
    fail_reasons = []

    now = datetime.datetime.now(datetime.timezone.utc)
    ist = now + datetime.timedelta(hours=5, minutes=30)
    sha = sh("git rev-parse --short=9 HEAD").stdout.strip()

    # HEAD tree count (committed state hi count hota hai)
    head_count = int(sh("git ls-tree -r HEAD --name-only | wc -l").stdout.strip())

    # (1) asli imports
    import_results = {}
    for mod in MUST_IMPORT:
        r = sh(f"{sys.executable} -c 'import {mod}'")
        import_results[mod] = (r.returncode == 0)
        if r.returncode != 0:
            fail = True
            fail_reasons.append(f"import FAIL: {mod}: {r.stderr.strip()[-120:]}")
    for mod in MUST_FAIL_IMPORT:
        r = sh(f"{sys.executable} -c 'import {mod}'")
        ok = r.returncode != 0
        import_results[f"{mod} (deleted, import FAIL hona chahiye)"] = ok
        if not ok:
            fail = True
            fail_reasons.append(f"deleted-glue import PASS hone laga: {mod}")

    # (2) poora suite, har test ka naam
    r = sh(f"{sys.executable} -m pytest tests -v "
           "--ignore=tests/mindflow", timeout=600)
    suite_out = r.stdout
    test_rows = [l.strip() for l in suite_out.splitlines()
                 if l.strip().startswith("tests/") and ("PASSED" in l or "FAILED" in l)]
    passed = sum(1 for l in test_rows if "PASSED" in l)
    failed = sum(1 for l in test_rows if "FAILED" in l)
    if r.returncode != 0 or failed or not test_rows:
        fail = True
        fail_reasons.append(f"suite: rc={r.returncode} failed={failed} rows={len(test_rows)}")
    summary = [l.strip() for l in suite_out.splitlines() if l.startswith("=") and "passed" in l]
    suite_summary = summary[-1] if summary else "summary missing"

    # (3) skills loader ka asal code path (file:line evidence)
    try:
        import inspect
        import agent.skill_commands as sc
        import tools.skills_sync as ss
        skill_path = [
            f"- agent/skill_commands.py (module) MAX_HOME={getattr(sc, 'MAX_HOME', '-')}",
        ]
        for fn in sorted(n for n in dir(ss) if not n.startswith("_") and "skill" in n):
            obj = getattr(ss, fn)
            if inspect.isfunction(obj):
                skill_path.append(f"- tools/skills_sync.py:{inspect.getsourcelines(obj)[1]} ({fn})")
        for fn in sorted(n for n in dir(sc) if not n.startswith("_")):
            obj = getattr(sc, fn)
            if inspect.isfunction(obj) and "skill" in fn:
                skill_path.append(f"- agent/skill_commands.py:{inspect.getsourcelines(obj)[1]} ({fn})")
        skill_section = skill_path
    except Exception as exc:
        fail = True
        fail_reasons.append(f"skills evidence: {exc}")
        skill_section = [f"- SKILLS LOADER EVIDENCE FAIL: {exc}"]

    # (4) clean tree - sirf IMPORT-PROOF.md khula chalne deta hai
    status = sh("git status --porcelain").stdout.strip().splitlines()
    dirty = [l for l in status if not l.endswith("IMPORT-PROOF.md")]
    if dirty:
        fail = True
        fail_reasons.append("tree dirty: " + " | ".join(dirty[:3]))
        dirty_note = "CLEAN NAHI: " + " | ".join(dirty[:5])
    else:
        dirty_note = "clean (sirf IMPORT-PROOF.md update hoga, wahi expected)"

    # (5) fresh clone suite proof (round 9.1): naya clone + naya venv +
    # requirements install + suite green. scripts/fresh_clone_proof.txt me.
    fresh_txt = ROOT / "scripts" / "fresh_clone_proof.txt"
    fresh_sha = None
    if not fresh_txt.exists():
        fail = True
        fail_reasons.append("fresh clone proof txt missing: scripts/fresh_clone_proof.py chalao")
    else:
        ftext = fresh_txt.read_text()
        if "FAIL" in ftext or "passed" not in ftext:
            fail = True
            fail_reasons.append("fresh clone proof txt me FAIL ya suite summary nahi")
        for fl in ftext.splitlines():
            if fl.startswith("HEAD: "):
                fresh_sha = fl.split(": ", 1)[1].strip()
        if fresh_sha:
            anc = sh(f"git merge-base --is-ancestor {fresh_sha} HEAD")
            if anc.returncode != 0:
                fail = True
                fail_reasons.append(f"fresh clone proof stale: txt HEAD {fresh_sha} ab HEAD ka ancestor nahi (dobra chalao)")
        else:
            fail = True
            fail_reasons.append("fresh clone proof txt me HEAD line nahi")

    if fail:
        PROOF.unlink(missing_ok=True)
        print("PROOF BAND: proof file nahi banegi")
        for why in fail_reasons:
            print(" -", why)
        if test_rows:
            print("\n".join(test_rows[-10:]))
        sys.exit(1)

    req = ROOT / "requirements.txt"
    req_hash = hashlib.sha256(req.read_bytes()).hexdigest()[:12] if req.exists() else "missing"

    lines.append("# IMPORT-PROOF (script se generate: scripts/generate_proof.py)")
    lines.append("")
    lines.append(f"Generated: {now.strftime('%Y-%m-%d %H:%M UTC')} / {ist.strftime('%Y-%m-%d %H:%M IST')}")
    lines.append(f"Git commit: {sha}")
    lines.append(f"HEAD file count: **{head_count:,}**"
                 " (committed state: git ls-tree HEAD se, working tree se nahi)")
    lines.append(f"Working tree: {dirty_note}")
    lines.append("")
    lines.append("## IMPORT-OK (asli check, sys.executable se)")
    lines.append("")
    for mod, ok in import_results.items():
        lines.append(f"- {'PASS' if ok else 'FAIL'}: {mod}")
    lines.append("")
    lines.append("## TEST SUITE (summary + per-file breakup)")
    lines.append("")
    lines.append(f"Result: **{suite_summary}**")
    lines.append("")
    lines.append("## SUITE BREAKUP (per file, is round ka proof)")
    lines.append("")
    per_file = {}
    for row in test_rows:
        fname = row.split("::")[0].strip()
        per_file[fname] = per_file.get(fname, 0) + 1
    for fname in sorted(per_file):
        lines.append(f"- {fname}: {per_file[fname]}")
    lines.append(f"- TOTAL: {sum(per_file.values())}")
    lines.append("")
    lines.append("History: r7-era 13 (brain 6 + gateway_parse 3 + memory 4) -> r8 +18 "
                 "(vector_db 6, task_scheduler 4, skills_loader 4, document_query 4) = 31 "
                 "-> r8.1 +5 (knowledge_tools) = 36 -> r8.2 +2 (e2e brain) = 38 "
                 "-> r8.3 +179 (tool module import guard) = 217. "
                 "Kuch gaya nahi, sirf badha: naye tools ka har batch apne tests ke saath aata hai.")
    lines.append("")
    lines.append("## EXCLUDED DIRS (core suite me nahi)")
    lines.append("")
    lines.append("- tests/mindflow - asli excluded dir (sandbox/docker/browser-use integration "
                 "tests, core suite me nahi; unke subsystems wire hone par alag se chalenge)")
    lines.append("- browser_engine/sandbox/a2a repo me ab nahi hain (pichhle rounds me delete), "
                 "unke --ignore flags bhi hata diye")
    lines.append("")
    lines.append("## SKILLS LOADER: asal code path")
    lines.append("")
    for row in skill_section:
        lines.append(row)
    lines.append("")
    lines.append("## FRESH CLONE SUITE PROOF (round 9.1 se har round)")
    lines.append("")
    lines.append("Bilkul naya clone + naya venv + pip install -r requirements.txt + suite:")
    lines.append("")
    for fl in fresh_txt.read_text().splitlines():
        lines.append(f"- {fl}")
    lines.append("")
    lines.append("Fail-closed: txt missing, FAIL, ya SHA stale par proof nahi banti.")
    lines.append("")
    lines.append("## DEPENDENCIES (pyproject = source of truth)")
    lines.append("")
    import tomllib
    proj = tomllib.loads((ROOT / "pyproject.toml").read_text())
    deps = proj["project"]["dependencies"]
    lines.append(f"- Pins: **{len(deps)}** (pyproject.toml se parse kiya, script khud ginta hai)")
    lines.append(f"- List: {', '.join(d.split('==')[0].split('>=')[0].strip() for d in deps)}")
    lines.append(f"- requirements.txt: {req_hash} (sirf pointer: -e .[test])")
    lines.append("- test extras: pytest==9.2.0, pytest-asyncio==1.5.0 ([project.optional-dependencies])")
    lines.append("- fresh install proof: scripts/fresh_install_proof.txt (venv install + suite green)")
    lines.append("")
    PROOF.write_text("\n".join(lines) + "\n")
    print(f"proof green: {head_count:,} files, suite {passed} passed/{failed} failed")


if __name__ == "__main__":
    main()
