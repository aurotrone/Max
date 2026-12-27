# Max PORT-MAP — checklist

Rule (Aarav, 2026-12-27): har feature source agents ke code se aayega, scratch nahi.
Har row ka status: TODO -> PORTED (source path ke saath) -> TESTED.
Source copies: /workspace/max-build/sources/ (fresh clones, 2026-12-27, HEAD neeche note).

## 1) kunomax (github.com/aurotrone/kunomax @ 5b6a99a7, Python, MIT) — CORE donor
| Feature | Source path | Max target | Status |
|---|---|---|---|
| Agent runtime (chat loop, agent init, memory-provider hooks) | max_agent/agent/* | max/agent/ | COPIED |
| 38 model-providers (multi-API support) | plugins/model-providers/* | max/plugins/model-providers/ | COPIED |
| Provider profile registry (get_provider_profile) | providers/*.py | max/providers/ | COPIED |
| 35 skills (14 core + 23 optional) | skills/ + optional-skills/ | max/skills/ | COPIED |
| 187 tools | tools/* | max/tools/ | COPIED |
| Gateways (392 files: telegram, whatsapp, discord...) | gateway/* | max/gateway/ | COPIED |
| 11 bots | bots/* | max/bots/ | COPIED |
| Browser engine (18 modules) | browser/* | max/browser/ | COPIED |
| Cron / scheduled work | cron/* | max/cron/ | COPIED |
| Approval (risky work pe permission) | approval/* | max/approval/ | COPIED |
| SDK + CLI | max_sdk/, max_cli/ | max/sdk/, max/cli.py | COPIED |
| ACP adapter | acp_adapter/ | max/acp_adapter/ | COPIED |
| Persistence / sessions | persistence/ | max/persistence/ | COPIED |
| Speech | speech/ | max/speech/ | COPIED |
| Secrets port | max_secret_port/ | max/secret_port/ | COPIED |

## 2) aurotrone (github.com/aurotrone/aurotrone @ b5b74627d, Node/TS, MIT) — EXTENSIONS donor
| Feature | Source path | Max target | Status |
|---|---|---|---|
| 197 extensions | extensions/* | Max ke loader se | COPIED |
| 55 skills | skills/* | max/skills/ | PARTIAL (sirf 7/52 root skills me mile, node_stack/sports abhi rakha — baaki landing agli rounds) |
| Apps (mobile/desktop) | apps/* | reference | COPIED |

## 3) kun-zero (github.com/aurotrone/kun-zero @ 8a1e02c, Python, MIT) — PLUGINS donor
| Feature | Source path | Max target | Status |
|---|---|---|---|
| 50 plugins | plugins/* | max/plugins/ | COPIED |
| 8 skills | skills/* | max/skills/ | COPIED |
| 19 tools | tools/* | max/tools/ | COPIED |
| Webui + api | webui/, api/ | reference (Max apna webui banayega) | COPIED |

## 4) use-me (github.com/aurotrone/use-me @ 27d8580, Python, MIT) — BROWSER donor
| Feature | Source path | Max target | Status |
|---|---|---|---|
| 47 browser modules (full engine) | use_me/* | max/browser_engine/ | COPIED |
| 6 skills | skills/* | max/skills/ | COPIED |

## 5) auro-mind (github.com/aurotrone/auro-mind @ 3e53ff6, Python, MIT) — FLOWS donor
| Feature | Source path | Max target | Status |
|---|---|---|---|
| Flow engine (planning + execution flows) | app/flow/* | max/flows/ | COPIED |
| Tools | app/tool/* | max/tools/ | COPIED |
| MCP server | run_mcp_server.py, protocol/ | max/mcp/ | COPIED |

## Port order
1. max core (agent runtime + providers + gateways) — Max ki neenv
2. agent_hub plugins + max flows + browser_engine browser
3. aurotrone extensions/skills bridge
Har batch ka report Aarav ko source ke naam ke saath.


Round 2 (consolidation, one-pethi rules) started 2026-12-27 evening:
- common core dedupe: agent loop/tools/providers/approval stay as the single max-based core at repo root
- browser engine: use_me is the single engine (max browser session files keep only what the core runtime needs)
- Max's own brain/memory/telegram gateway (max/) wires into the core runtime; NVIDIA provider stays the live-tested one
- subtrees delete feature-by-feature once their unique features land and tests pass
- license audit recorded in SOURCE-RECORD.md; attributions in THIRD_PARTY_NOTICES.md
- round 2a: max/core/brain.py wired to max AIAgent (one shared agent loop); NVIDIA direct call demoted to fallback; real-test pending on studio
- round 2a TEST PASS 2026-12-27 18:18 IST: studio pe max AIAgent + NVIDIA core loop ne real jawab diya (2+2 -> '4', AGENT_ERR None); gateway restart ho gaya naye brain ke sath (pid 37971). Optional plugin deps (web tools) agli rounds me.
- round 2b TEST PASS 18:25 IST: tools live through core loop (bash date -> real output), fastapi dep lagaya, 0 load failures; round 2c: Max skeleton tool/skill stubs retire, max toolset hi ek registry
- round 2c 18:26 IST: ONE tool registry = max core toolsets (Max skeleton max/tools + max/skills deleted, max/core/tools.py ab sirf /help catalog jo cached agent ke real tools list karta hai). Browser decision: ONE browser subsystem = max browser/ (CDP sessions, supervisor, real profile, lightpanda). use_me engine optional choice ke roop me rakha jayega (browser.engine=use_me wiring 2d), use_me ka automation code as-is available.
- round 5 / crate 1 (auro-mind -> mindflow), 2026-12-27: app/ package repo root pe `mindflow` bana (flow engine, sandbox, A2A protocol, MCP tools, prompts), entry scripts (main.py, run_flow.py, run_mcp.py, run_mcp_server.py, sandbox_main.py), config/ examples, requirements.txt, LICENSE (MIT manna_and_poem) sab andar. mind/ folder poora delete (crate gone, attribution LICENSE ke saath). Compat fixes: config loader ab PROJECT_ROOT + package-relative dono dekhta hai; DaytonaSettings.daytona_api_key default "" (bina daytona section config construct ho sake). Tests tests/mindflow me; pins (pydantic 2.10.6, mcp 1.5.0) follow. Test result: root suite 11/11 pass; mindflow suite 4 pass, baaki sandbox/docker tests is machine pe Docker daemon ke bina fail (env-limited, Docker wale host pe chalega). Dedupe baaki (agli rounds): mindflow llm.py ka apna LLM path core providers me fold karna hai.
- round 5 / crate 2 (use-me -> browser_engine), 2026-12-27: package pehle se hi repo root pe root-level package hai (import browser_engine OK, syntax check 0 bad). Consolidation: source-named skill folders skills/use-me + skills/skills/use-me ko skills/browser-engine me rename kiya (m363: koi source-named folder nahi). mindflow ka [mcp] server_reference app.mcp.server -> mindflow.mcp.server (purane package ka stale path). Smoke test real: from browser_engine import Browser; Browser('chromium') construct OK (1.0 API: BrowserConfig hata chuka hai, options Browser(...) ko jaati hain). Playwright pip package installed. Koi cross-wire nahi: mindflow browser_use tool engine ko MCP server "browser_use" ke through connect karta hai (config-driven), jo ab browser_engine ke apne MCP module se serve hota hai. Core (max_agent) ka apna browser stack alag chalta rahega (dedupe decision agle round pe note).
- round 5 / crate 3 (kun-zero -> agent_hub), 2026-12-27: pehla pass. (1) 3.12-only 'type X = Literal' aliases 3.11-compatible assignment form me likhe (helpers/plugins.py x2, helpers/subagents.py x1). (2) round-4b brand-scrub ki ek galat sed pakdi aur theek ki: 'Agent Hub' ne 7 files me camelCase identifiers tod diye the (Agent HubFastA2A, Agent HubMicrosoftTunnel, Agent HubAdapter, tests x2, registry.py) — sab 'AgentHub' wapas jode, ab agent_hub ke 984 py files ka syntax check 0 bad. (3) agent_hub ka poora test suite is machine pe nahi chal sakta (262 test files, 182 collection errors — agent-zero ka poora runtime deps mangta hai: docker, faiss-class, browsers) — wo test merge ke agle hisse me aayega; aaj ka outcome: crate ab import-ready hai. Agla round: agent_hub ki khaas cheezein (knowledge system, scheduler, plugins jo core me nahi hain) core me laani, fir folder delete.

## Round 5 fixes (crate 3 ke baad, Aarav ke 6 points), 2026-12-27
- (1) import-ready ka proof asal output ke saath IMPORT-PROOF.md me committed (max, max.core.brain, max_cli, mindflow, browser_engine, browser_engine.skills.browser_skill, agent_hub — sab OK).
- (2) tests/test_brain.py ka mock sahi kiya: private _agent_for patch hataya, ab agent-cache seeding + agent-start/turn failure fallback (3 naye cases), suite output IMPORT-PROOF.md me. Sandbox ke bahar 17/17 pass; sandbox tests Docker-gated (unchanged).
- (3) logs/*.log (14 tracked runtime logs) repo se hataye, .gitignore me logs/ add.
- (4) PORT-MAP donor attribution asal naam par wapas: kunomax (5b6a99a7), kun-zero (8a1e02c), use-me (27d8580), auro-mind (3e53ff6) — brand-scrub me Max-side naam lag gaye the.
- (5) browser_engine skills duplicate ek kiya: canonical browser_engine/skills/browser-engine/SKILL.md rakha, skills/skills/browser-engine delete. skills/use_me.py -> browser_skill.py rename, aur browser_engine ke sab py/md me bacha 'Use Me' prose 'browser-engine' kiya (43 files; USE_ME_API_KEY env var functional raha, qa reference use-me-v2.md -> browser-qa-v2.md).
- (6) file count har round ab pehle vs baad: 94871 -> 94857 (-14).


## Round 6 (asli consolidation pass 1), 2026-12-27: agent_hub folder DELETE, node_stack ref cleanup
- agent_hub (kun-zero/agent-zero crate, 3358 files, 984 py) ka pass: unique code neutral gharon me land kiya, baaki delete, folder gone.
- Landed (moves, 100% code preserved): agent_hub/prompts -> prompts/ (71 md), agent_hub/knowledge -> knowledge/ (knowledge library), agent_hub/helpers -> helpers/ (220 py, loader path PLUGINS_DIR plugins -> tool_plugins fix), agent_hub/plugins -> tool_plugins/ (1149 files, 50 plugins), agent_hub/extensions -> hook_extensions/ (161, python lifecycle hooks), agent_hub/tools -> tool_plugins/tools/ (19, disabled ._py copies delete), agent_hub/skills -> skills/ (7 dev skills, a0-* naam scrub: create-agent, create-plugin, runtime-dev, manage-plugin, build-skill, scheduled-tasks, setup-cli). Import sed 327 files: plugins.* -> tool_plugins.*, extensions.* -> hook_extensions.*, tools.* -> tool_plugins.tools.* (root tools/ se collision bachaya).
- Deleted (core me pehle se hai / sirf reference): agents/ + agent.py (agent-zero ka apna loop — core ka max_agent loop live-tested hai, ek loop rule), webui/ + api/ (Max apna webui banayega — reference), docs/, docker/, tests/ (Docker-gated), conf/, scripts/, lib/, usr/, security-review, .github/, .vscode/, run_ui/run_tunnel/initialize/preload/prepare/models/requirements/license files. License attribution THIRD_PARTY_NOTICES.md (kun-zero, MIT, Agent Zero s.r.o.) me pehle se recorded.
- Proof: moved trees compile 640/640 OK; helpers.dirty_json/kvp/tokens/strings/errors/rate_limiter import OK (simpleeval dep lagaya); root suite 17/17 pass.
- Wiring backlog (agli rounds, 154 files flagged): tool_plugins/hook_extensions/helpers ke engine-coupled modules abhi core loop pe wire nahi hain ("from agent import" refs) — unique capabilities (knowledge RAG/vector_db, task_scheduler, document_query, call_subordinate, chat branching/compaction plugins) core loop ke tool adapters banenge, tab ye code live hoga.
- node_stack pass 1: reference-only dirs delete (docs 1380, CHANGELOG 224, contributing 105, examples 10, .github 272, deploy 5). src/ (31.5k) ka per-subsystem port-verification pass agli round — tabhi folder delete. skills overlap check: 45/52 skills root me nahi mile, isliye node_stack/sports/skills rakha gaya (map row COPIED -> PARTIAL fix).
- File count: 94857 (round 5 baad, 47639e20e) -> 91163 (-3694, 6071dde0e). Tests: sandbox ke bahar 17/17 pass (proof IMPORT-PROOF.md me).

## Round 7 (backlog + delete pass + src map), 2026-12-27
- Wiring backlog: 154 engine-importing files ka faisla BACKLOG.md me har naam ke saath — WIRE 13 (vector_db + document_query + scheduler r8; tools adapter + goal + search + notify r9; orchestrator r10), DELETE 141 (webui glue, gateway-covered channels, core-covered browser/memory/sandbox).
- Delete pass (commit ec1deed37): hook_extensions/ poora (161), tool_plugins ke 44 glue plugins, helpers se 60 files (30 .py + 30 .dox.md). File count 91164 → 89977 (-1187). Tests 17/17. mindflow ke 2 py3.11 f-string bug fix (data_visualization.py).
- webui/api: BACKLOG me saaf likha ki ye features Max me MISSING hain; REST API r13 (Jan 2), minimal webui uske baad.
- node_stack/src map (commit f39ae8624): 124 top-level entries = 77 subsystem dirs + 47 loose files, src total 31562. gateway PORTED-CANDIDATE, skills/node-host/worker/daemon/templates PENDING-PORT, baaki VERIFY.
- Skills 45/52 landing plan BACKLOG me: r8 loader (max/core/skills.py) + 5 batches 9-9 (r8-r12).
- apps/contributors/plugin-catalog faisla BACKLOG me dates ke saath: contributors + plugin-catalog r8 delete; apps port r15+; apps/docs r13 delete.
- File count: 91163 (round 6, 6071dde0e) → 91164 (BACKLOG.md add, b8b465cf3) → 89977 (delete pass, ec1deed37, -1187). Tests 17/17 (proof IMPORT-PROOF.md).
