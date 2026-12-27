#!/usr/bin/env python3
"""Verify the source repos Max learns from and write SOURCE-RECORD.md + manifest.

Every clone is checked fresh: HEAD commit, file count, size, license file.
Nothing is trusted from memory; this script is the proof.
"""
from __future__ import annotations

import json
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

SOURCES_DIR = Path(__file__).resolve().parent.parent.parent / "sources"


def sh(*args: str, cwd: Path) -> str:
    return subprocess.run(args, cwd=cwd, capture_output=True, text=True, check=True).stdout.strip()


def main() -> int:
    if not SOURCES_DIR.exists():
        print(f"no sources dir at {SOURCES_DIR}", file=sys.stderr)
        return 1
    records = []
    for repo in sorted(p for p in SOURCES_DIR.iterdir() if (p / ".git").exists()):
        sha = sh("git", "rev-parse", "HEAD", cwd=repo)
        origin = sh("git", "config", "--get", "remote.origin.url", cwd=repo)
        files = int(sh("bash", "-c", "find . -type f -not -path './.git/*' | wc -l", cwd=repo))
        size = subprocess.run(["du", "-sh", str(repo)], capture_output=True, text=True, check=True).stdout.split()[0]
        lic = "yes" if (repo / "LICENSE").exists() else "no"
        records.append({"name": repo.name, "origin": origin, "head": sha, "files": files, "size": size, "license": lic})

    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    manifest_path = SOURCES_DIR / "manifest.json"
    manifest_path.write_text(json.dumps({"verified_at": now, "sources": records}, indent=2) + "\n")

    lines = [
        "# Source record",
        "",
        f"Verified: {now} UTC. Each row is a fresh read of the local clone, not a cached claim.",
        "",
        "| source | origin | HEAD | files | size | LICENSE |",
        "|---|---|---|---|---|---|",
    ]
    for r in records:
        lines.append(f"| {r['name']} | {r['origin']} | `{r['head'][:12]}` | {r['files']} | {r['size']} | {r['license']} |")
    lines.append("")
    lines.append("Provenance and absorption rules live in the owner record; nothing here links Max's name to any upstream brand.")
    (Path(__file__).resolve().parent.parent / "SOURCE-RECORD.md").write_text("\n".join(lines) + "\n")
    print(json.dumps(records, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
