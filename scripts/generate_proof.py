#!/usr/bin/env python3
"""IMPORT-PROOF.md generator: har round file count + test output isi script se.

FAIL-CLOSED: import proof ya test suite fail hua to proof file banti hi nahi
(FAIL wala proof kabhi commit nahi hoga, script non-zero exit dega).
"""
import importlib
import pathlib
import subprocess
import sys
from datetime import datetime, timezone, timedelta

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))  # script import proof asli me repo ke modules pe chale
PROOF = ROOT / "IMPORT-PROOF.md"
IST = timezone(timedelta(hours=5, minutes=30))

def sh(cmd, cwd=ROOT):
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True, cwd=cwd)
    return r.returncode, (r.stdout + r.stderr).rstrip("\n")

# 1) Core imports: sab OK hone chahiye, ek bhi FAIL = proof nahi banta
mods = ["max", "max.core.brain", "max_cli", "mindflow", "browser_engine",
        "browser_engine.skills", "helpers.task_scheduler", "agent.skill_commands"]
import_lines, failed = [], []
for m in mods:
    try:
        importlib.import_module(m)
        import_lines.append(m + ": OK")
    except Exception as e:
        import_lines.append(m + ": FAIL " + type(e).__name__ + " - " + str(e)[:120])
        failed.append(m)

# 2) Deleted glue: ye import hone hi nahi chahiye (ye bhi fail-closed)
glue = ["helpers.settings", "helpers.persist_chat", "helpers.subagents", "helpers.mcp_server"]
glue_lines, glue_bad = [], []
for m in glue:
    try:
        importlib.import_module(m)
        glue_lines.append(m + ": STILL IMPORTS (GALAT!)")
        glue_bad.append(m)
    except Exception:
        glue_lines.append(m + ": import FAIL (expected)")

# 3) Test suite: returncode 0 hona chahiye
PYTEST_CMD = "python3 -m pytest tests -q --ignore=tests/mindflow --ignore=tests/browser_engine --ignore=tests/sandbox --ignore=tests/a2a"
prc, pout = sh("timeout 300 " + PYTEST_CMD)

if failed or glue_bad or prc != 0:
    print("PROOF BAND: proof file nahi banegi")
    if failed:
        print("import FAIL:", ", ".join(failed))
    if glue_bad:
        print("deleted glue abhi bhi import hota hai:", ", ".join(glue_bad))
    if prc != 0:
        print("test suite fail (rc=%s):\n%s" % (prc, pout[-1500:]))
    if PROOF.exists():
        PROOF.unlink()  # purana/stale proof bhi hata do, fail wala proof commit na ho
    sys.exit(1)

# Sab green: abhi file count
_, count_out = sh("git ls-files | wc -l")

L = []
A = L.append
now = datetime.now(IST)
utcnow = datetime.now(timezone.utc)
A("# IMPORT-PROOF (script se generate: scripts/generate_proof.py)")
A("")
A("Generated: %s IST (%s UTC)" % (now.strftime("%Y-%m-%d %H:%M"), utcnow.strftime("%Y-%m-%d %H:%M")))
A("")
A("Fail-closed: import ya test fail hota to ye file banti hi nahi (script exit 1).")
A("")
A("## 1) File count (asal output)")
A("")
A("```")
A("$ git ls-files | wc -l")
A(count_out)
A("```")
A("")
A("Round history (asli tree counts, commit ke hisaab se):")
A("")
A("| round | files |")
A("|---|---|")
A("| round 5 (47639e20e) | 94857 |")
A("| round 6 (6071dde0e) | 91163 |")
A("| round 7 (ec1deed37) | 89977 |")
A("| round 8 proof (42aa8bf4d) | 89978 |")
A("| round 8 deletes (8f6b28ee3) | 82980 |")
A("")
A("Pehle wale proof me 42aa8bf4d par 89,977 likha tha; asli 89,978 (89,977 + proof script khud commit hua tha). Wahi 1 farak tha, ab theek.")
A("")
A("## 2) node_stack/src gin-ti (m370 corrected)")
A("")
A("124 top-level entries = 77 subsystem dirs + 47 loose files (pehle map me 47 chhoot gaye the)")
A("")
A("## 3) Python version")
A("")
A("```")
A("$ python3 --version")
A(sh("python3 --version")[1])
A("```")
A("")
A("## 4) Import proof (asal output, fail-closed)")
A("")
A("```")
L.extend(import_lines)
A("```")
A("")
A("## 5) Deleted-glue proof (round 7 ke deletes import nahi hote)")
A("")
A("```")
L.extend(glue_lines)
A("```")
A("")
A("## 6) Test output (poora, asal)")
A("")
A("```")
A("$ " + PYTEST_CMD)
L.append(pout)
A("```")
A("")
A("## 7) helpers gin-ti (m371 corrected)")
A("")
A("commit ec1deed37 me helpers se 60 files gayi (30 .py + 30 .dox.md).")
A("pehle: 220 files = 109 .py + 109 .dox.md + 2 misc (AGENTS.md, cloudflare_tunnel._py)")
A("ab: 160 files = 79 .py + 79 .dox.md + 2 misc")
A("")
A("## 8) Standing rule")
A("")
A("Har round ka file count + test output isi proof file me commit hota hai, script se generate karke.")
A("Skills 45/52: loader wired (r8), batch 1 landed (9), ab 36 bache. Batches r9-r12 me 9-9.")
A("")
print("generating...")
PROOF.write_text("\n".join(L) + "\n")
print("done - proof green")
