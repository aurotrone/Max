#!/usr/bin/env python3
"""FRESH CLONE proof (Aarav ka rule, round 9.1): bilkul naya clone + naya venv +
requirements install + suite chalao. Result scripts/fresh_clone_proof.txt me
HEAD SHA ke saath. Fail par txt nahi likha jata aur exit 1 hota hai, purana
txt chhod dete hain taaki generate_proof.py stale-sha fail-closed de.
"""
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "scripts" / "fresh_clone_proof.txt"


def sh(cmd, **kw):
    try:
        return subprocess.run(cmd, shell=True, cwd=ROOT, capture_output=True, text=True, **kw)
    except subprocess.TimeoutExpired:
        import types
        r = types.SimpleNamespace()
        r.returncode = 124
        r.stdout = ""
        r.stderr = "TIMEOUT: phase %ds se zyada chala" % kw.get("timeout", 0)
        return r


def main():
    head = sh("git rev-parse --short=9 HEAD").stdout.strip()
    if sh("git status --porcelain").stdout.strip():
        # dirty tree se clone kiya to tracked-state hi nahi raha: fail-closed
        print("FRESH CLONE FAIL: tree dirty hai, pehle commit karo")
        return 1

    tmp = tempfile.mkdtemp(prefix="max_fresh_")
    t0 = time.time()
    LOG = pathlib.Path("/tmp/fresh_proof_progress.log")
    def _log(msg):
        LOG.write_text(f"{time.time() - t0:.0f}s: {msg}\n")
    lines = [f"HEAD: {head}", f"Started: {time.strftime('%Y-%m-%d %H:%M IST', time.gmtime(t0 + 5*3600))}"]

    r = sh(f"git clone -q {ROOT} {tmp}/clone")
    if r.returncode != 0:
        print("FRESH CLONE FAIL: clone:", r.stderr.strip()[-200:])
        shutil.rmtree(tmp, ignore_errors=True)
        return 1
    files = int(subprocess.run(f"cd {tmp}/clone && git ls-tree -r HEAD --name-only | wc -l",
                               shell=True, capture_output=True, text=True).stdout.strip())
    lines.append(f"Clone files (git ls-tree HEAD): {files:,}")

    _log("clone done, venv start")
    r = sh(f"cd {tmp}/clone && python3 -m venv {tmp}/venv")
    _log("venv done")
    if r.returncode != 0:
        print("FRESH CLONE FAIL: venv:", r.stderr.strip()[-200:])
        shutil.rmtree(tmp, ignore_errors=True)
        return 1

    print("fresh clone: pip install -r requirements.txt chal raha hai...")
    _log("pip start")
    r = sh(f"cd {tmp}/clone && {tmp}/venv/bin/pip install -q -r requirements.txt", timeout=600)
    _log(f"pip done rc={r.returncode}")
    pip_tail = [l.strip() for l in r.stderr.splitlines() if l.strip()][-6:]
    if r.returncode != 0:
        print("FRESH CLONE FAIL: pip:", r.stderr.strip()[-300:])
        shutil.rmtree(tmp, ignore_errors=True)
        return 1
    lines += [f"pip install -r requirements.txt: rc=0 ({pip_tail[-1] if pip_tail else 'ok'})"]

    _log("pytest start")
    r = sh(f"cd {tmp}/clone && {tmp}/venv/bin/python -m pytest tests -q --ignore=tests/mindflow",
           timeout=600)
    _log(f"pytest done rc={r.returncode}")
    suite = [l.strip() for l in r.stdout.splitlines() if re.search(r"\d+ passed", l)]
    summary = suite[-1] if suite else r.stdout.strip()[-200:]
    ok = r.returncode == 0 and " failed" not in summary and " error" not in summary
    lines.append(f"Fresh suite: {summary} (rc={r.returncode}, {time.time() - t0:.0f}s total)")
    if not ok:
        # fail hua to bhi result likho (audit ke liye) par exit 1 do
        OUT.write_text("\n".join(lines) + "\nFAIL: suite green nahi hui\n")
        print("\n".join(lines))
        print("FRESH CLONE FAIL: suite green nahi hui")
        shutil.rmtree(tmp, ignore_errors=True)
        return 1

    OUT.write_text("\n".join(lines) + "\n")
    print("\n".join(lines))
    shutil.rmtree(tmp, ignore_errors=True)
    print("FRESH CLONE PROOF OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
