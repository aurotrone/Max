Round 7 proof (taaza, 2026-12-27 14:09 IST)
============================================================

[1] FILE COUNT (asal output)
$ git ls-files | wc -l
89977

$ git ls-files node_stack/src | wc -l
31562

[2] node_stack/src subsystem gin-ti (m370 correction, ek gin-ti)
$ git ls-files node_stack/src | cut -d/ -f3 | sort -u | wc -l  ->  124 top-level entries
   - top-level DIRS (subsystems): 77
   - loose top-level FILES jo pehle map me chhoot gaye the: 47 (ab map me add)
   47 loose files: entry/runtime/index/library/logger/polls/utils/version/globals
   + unke tests + docker-healthcheck/dockerfile/browser-lifecycle-cleanup + tsconfig.json

[3] IMPORT PROOF (asal output)
  max: OK
  max.core.brain: OK
  max_cli: OK
  mindflow: OK
  browser_engine: OK
  browser_engine.skills: OK

[4] DELETED-GLUE PROOF (round 7 me delete hue modules ab import nahi hote)
  helpers.settings: import FAIL (expected - delete ho chuka)
  helpers.persist_chat: import FAIL (expected - delete ho chuka)
  helpers.subagents: import FAIL (expected - delete ho chuka)
  helpers.mcp_server: import FAIL (expected - delete ho chuka)

[5] TEST OUTPUT (asal)
$ python3 -m pytest tests -q --ignore=tests/mindflow/sandbox
-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
17 passed, 6 warnings in 2.61s

[6] helpers delete ka sach (m370 point 3)
  commit ec1deed37 me helpers se kul 60 files gayi (30 .py + 30 .dox.md)
  helpers pehle: 220 files (111 .py + 109 .dox.md)  ->  ab: 160 files (81 .py)

[7] Round 7 commits: b8b465cf3 (BACKLOG 154), ec1deed37 (delete pass, 91164->89977),
    f39ae8624 (src map), 60ddf0297 ( IMPORT-PROOF galti se khali commit - is refresh se theek)

[8] STANDING RULE: har round ka file count + test output isi proof file me commit hota hai.

[9] loose 47 files ki poori list:
node_stack/src/browser-lifecycle-cleanup.test.ts
node_stack/src/browser-lifecycle-cleanup.ts
node_stack/src/docker-build-cache.test.ts
node_stack/src/docker-healthcheck.test.ts
node_stack/src/docker-healthcheck.ts
node_stack/src/docker-image-digests.test.ts
node_stack/src/dockerfile.test.ts
node_stack/src/entry.compile-cache.test.ts
node_stack/src/entry.compile-cache.ts
node_stack/src/entry.memory-json.test.ts
node_stack/src/entry.plugin-help.test.ts
node_stack/src/entry.release-launcher.test.ts
node_stack/src/entry.respawn-diagnostics.test.ts
node_stack/src/entry.respawn.test.ts
node_stack/src/entry.respawn.ts
node_stack/src/entry.run-main.test.ts
node_stack/src/entry.test.ts
node_stack/src/entry.ts
node_stack/src/entry.version-fast-path.test.ts
node_stack/src/entry.version-fast-path.ts
node_stack/src/global-state.ts
node_stack/src/globals.test.ts
node_stack/src/globals.ts
node_stack/src/index.entrypoint.test.ts
node_stack/src/index.test.ts
node_stack/src/index.ts
node_stack/src/install-sh-version.test.ts
node_stack/src/library.test.ts
node_stack/src/library.ts
node_stack/src/logger.test.ts
node_stack/src/logger.ts
node_stack/src/logging.ts
node_stack/src/param-key.ts
node_stack/src/plugin-activation-boundary.test.ts
node_stack/src/poll-params.test.ts
node_stack/src/poll-params.ts
node_stack/src/polls.test.ts
node_stack/src/polls.ts
node_stack/src/runtime-artifacts.test.ts
node_stack/src/runtime-artifacts.ts
node_stack/src/runtime.test.ts
node_stack/src/runtime.ts
node_stack/src/tsconfig.json
node_stack/src/utils.test.ts
node_stack/src/utils.ts
node_stack/src/version.test.ts
node_stack/src/version.ts
