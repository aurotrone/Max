# IMPORT-PROOF (script se generate: scripts/generate_proof.py)

Generated: 2026-12-27 20:03 IST (2026-12-27 14:33 UTC)

## 1) File count (asal output)

```
$ git ls-files | wc -l
82980
```

Round history (asli tree counts):

| round | files |
|---|---|
| round 5 (47639e20e) | 94857 |
| round 6 (6071dde0e) | 91163 |
| round 7 (ec1deed37) | 89977 |

## 2) node_stack/src gin-ti (m370 corrected)

124 top-level entries = 77 subsystem dirs + 47 loose files (pehle map me 47 chhoot gaye the)

## 3) Python version

```
$ python3 --version
Python 3.11.14
```

## 4) Import proof (asal output)

```
max: FAIL ModuleNotFoundError
max.core.brain: FAIL ModuleNotFoundError
max_cli: FAIL ModuleNotFoundError
mindflow: FAIL ModuleNotFoundError
browser_engine: FAIL ModuleNotFoundError
browser_engine.skills: FAIL ModuleNotFoundError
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
$ python3 -m pytest tests -q --ignore=tests/mindflow/sandbox
/workspace/.local/lib/python3.11/site-packages/pytest_asyncio/plugin.py:306: PytestDeprecationWarning: The configuration option "asyncio_default_fixture_loop_scope" is unset.
The event loop scope for asynchronous fixtures will default to the fixture scope. Future versions of pytest-asyncio will default the loop scope for asynchronous fixtures to "function" scope. Set the default fixture loop scope explicitly in order to avoid unexpected behavior in the future. Valid fixture loop scopes are: "function", "class", "module", "package", "session". Set it to "fixture-scope" to keep the current behavior.

  warnings.warn(PytestDeprecationWarning(_DEFAULT_FIXTURE_LOOP_SCOPE_UNSET))
.......................                                                  [100%]
=============================== warnings summary ===============================
../../.local/lib/python3.11/site-packages/pydantic/_internal/_config.py:295
../../.local/lib/python3.11/site-packages/pydantic/_internal/_config.py:295
../../.local/lib/python3.11/site-packages/pydantic/_internal/_config.py:295
../../.local/lib/python3.11/site-packages/pydantic/_internal/_config.py:295
  /workspace/.local/lib/python3.11/site-packages/pydantic/_internal/_config.py:295: PydanticDeprecatedSince20: Support for class-based `config` is deprecated, use ConfigDict instead. Deprecated in Pydantic V2.0 to be removed in V3.0. See Pydantic V2 Migration Guide at https://errors.pydantic.dev/2.10/migration/
    warnings.warn(DEPRECATION_MESSAGE, DeprecationWarning)

../../.local/lib/python3.11/site-packages/pydantic/_internal/_config.py:345
  /workspace/.local/lib/python3.11/site-packages/pydantic/_internal/_config.py:345: UserWarning: Valid config keys have changed in V2:
  * 'underscore_attrs_are_private' has been removed
    warnings.warn(message, UserWarning)

helpers/vector_db.py:2
  /workspace/max-build/repo/helpers/vector_db.py:2: DeprecationWarning: `langchain-community` is being sunset and is no longer actively maintained. See https://github.com/langchain-ai/langchain-community/issues/674 for details and migration guidance toward standalone integration packages.
    from langchain_community.vectorstores import FAISS

tests/mindflow/tools/test_browser_use_mcp.py::test_tool_images_follow_the_tool_result_as_user_messages
  /workspace/max-build/repo/mindflow/tool/base.py:50: PydanticDeprecatedSince20: The `__fields__` attribute is deprecated, use `model_fields` instead. Deprecated in Pydantic V2.0 to be removed in V3.0. See Pydantic V2 Migration Guide at https://errors.pydantic.dev/2.10/migration/
    return any(getattr(self, field) for field in self.__fields__)

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
23 passed, 7 warnings in 3.19s
```

## 7) helpers gin-ti (m371 corrected)

commit ec1deed37 me helpers se 60 files gayi (30 .py + 30 .dox.md).
pehle: 220 files = 109 .py + 109 .dox.md + 2 misc (AGENTS.md, cloudflare_tunnel._py)
ab: 160 files = 79 .py + 79 .dox.md + 2 misc

## 8) Standing rule

Har round ka file count + test output isi proof file me commit hota hai, script se generate karke.
