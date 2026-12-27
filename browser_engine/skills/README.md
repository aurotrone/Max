# browser_engine.skills

The `browser-engine` agent skill and its installer, behind the `browser-engine skill` command:

- `browser-engine/SKILL.md`: the skill. It is the `SKILL.md` of the pinned browser-harness release under the browser-engine
  name; `scripts/sync_browser_harness_skill.py` regenerates it and the repo copy in `skills/browser-engine/` from the
  installed harness. Bump the pin, `uv sync`, rerun the script.
- `browser_engine.py`: the renaming (name, description, OpenClaw install metadata).
- `install.py`: `browser-engine skill show` prints the skill. `browser-engine skill install` writes it to `~/.agents` and to
  each supported agent you have installed; `--target NAME` picks one, `--path DIR` a custom location.

The other skills (`cloud`, `open-source`, `qa`, `remote-browser`, `x402`) live in the repo's `skills/` directory.
