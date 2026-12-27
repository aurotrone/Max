# IMPORT-PROOF (script se generate: scripts/generate_proof.py)

Generated: 2026-12-27 20:16 IST (2026-12-27 14:46 UTC)

Fail-closed: import ya test fail hota to ye file banti hi nahi (script exit 1).

## 1) File count (asal output)

```
$ git ls-files | wc -l
82984
```

Round history (asli tree counts, commit ke hisaab se):

| round | files |
|---|---|
| round 5 (47639e20e) | 94857 |
| round 6 (6071dde0e) | 91163 |
| round 7 (ec1deed37) | 89977 |
| round 8 proof (42aa8bf4d) | 89978 |
| round 8 deletes (8f6b28ee3) | 82980 |

Pehle wale proof me 42aa8bf4d par 89,977 likha tha; asli 89,978 (89,977 + proof script khud commit hua tha). Wahi 1 farak tha, ab theek.

## 2) node_stack/src gin-ti (m370 corrected)

124 top-level entries = 77 subsystem dirs + 47 loose files (pehle map me 47 chhoot gaye the)

## 3) Python version

```
$ python3 --version
Python 3.11.14
```

## 4) Import proof (asal output, fail-closed)

```
max: OK
max.core.brain: OK
max_cli: OK
mindflow: OK
browser_engine: OK
browser_engine.skills: OK
helpers.task_scheduler: OK
agent.skill_commands: OK
```

## 5) Deleted-glue proof (round 7 ke deletes import nahi hote)

```
helpers.settings: import FAIL (expected)
helpers.persist_chat: import FAIL (expected)
helpers.subagents: import FAIL (expected)
helpers.mcp_server: import FAIL (expected)
```

## 6) Test output (poora, asal)

```
$ python3 -m pytest tests -q --ignore=tests/mindflow --ignore=tests/browser_engine --ignore=tests/sandbox --ignore=tests/a2a
...............................                                          [100%]
=============================== warnings summary ===============================
helpers/vector_db.py:2
  /workspace/max-build/repo/helpers/vector_db.py:2: DeprecationWarning: `langchain-community` is being sunset and is no longer actively maintained. See https://github.com/langchain-ai/langchain-community/issues/674 for details and migration guidance toward standalone integration packages.
    from langchain_community.vectorstores import FAISS

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
31 passed, 1 warning in 9.51s
/workspace/.local/lib/python3.11/site-packages/pytest_asyncio/plugin.py:306: PytestDeprecationWarning: The configuration option "asyncio_default_fixture_loop_scope" is unset.
The event loop scope for asynchronous fixtures will default to the fixture scope. Future versions of pytest-asyncio will default the loop scope for asynchronous fixtures to "function" scope. Set the default fixture loop scope explicitly in order to avoid unexpected behavior in the future. Valid fixture loop scopes are: "function", "class", "module", "package", "session". Set it to "fixture-scope" to keep the current behavior.

  warnings.warn(PytestDeprecationWarning(_DEFAULT_FIXTURE_LOOP_SCOPE_UNSET))
```

## 7) helpers gin-ti (m371 corrected)

commit ec1deed37 me helpers se 60 files gayi (30 .py + 30 .dox.md).
pehle: 220 files = 109 .py + 109 .dox.md + 2 misc (AGENTS.md, cloudflare_tunnel._py)
ab: 160 files = 79 .py + 79 .dox.md + 2 misc

## 8) Standing rule

Har round ka file count + test output isi proof file me commit hota hai, script se generate karke.
Skills 45/52: loader wired (r8), batch 1 landed (9), ab 36 bache. Batches r9-r12 me 9-9.

