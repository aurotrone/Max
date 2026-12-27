# Max PORT-MAP — checklist

Rule (Aarav, 2026-12-27): har feature source agents ke code se aayega, scratch nahi.
Har row ka status: TODO -> PORTED (source path ke saath) -> TESTED.
Source copies: /workspace/max-build/sources/ (fresh clones, 2026-12-27, HEAD neeche note).

## 1) kunomax (github.com/aurotrone/kunomax @ 5b6a99a7, Python, MIT) — CORE donor
| Feature | Source path | Max target | Status |
|---|---|---|---|
| Agent runtime (chat loop, agent init, memory-provider hooks) | kunomax_agent/agent/* | max/agent/ | TODO |
| 38 model-providers (multi-API support) | plugins/model-providers/* | max/plugins/model-providers/ | TODO |
| Provider profile registry (get_provider_profile) | providers/*.py | max/providers/ | TODO |
| 35 skills (14 core + 23 optional) | skills/ + optional-skills/ | max/skills/ | TODO |
| 187 tools | tools/* | max/tools/ | TODO |
| Gateways (392 files: telegram, whatsapp, discord...) | gateway/* | max/gateway/ | TODO |
| 11 bots | bots/* | max/bots/ | TODO |
| Browser engine (18 modules) | browser/* | max/browser/ | TODO |
| Cron / scheduled work | cron/* | max/cron/ | TODO |
| Approval (risky work pe permission) | approval/* | max/approval/ | TODO |
| SDK + CLI | kunomax_sdk/, kunomax_cli/ | max/sdk/, max/cli.py | TODO |
| ACP adapter | acp_adapter/ | max/acp_adapter/ | TODO |
| Persistence / sessions | persistence/ | max/persistence/ | TODO |
| Speech | speech/ | max/speech/ | TODO |
| Secrets port | kunomax_secret_port/ | max/secret_port/ | TODO |

## 2) aurotrone (github.com/aurotrone/aurotrone @ b5b74627d, Node/TS, MIT) — EXTENSIONS donor
| Feature | Source path | Max target | Status |
|---|---|---|---|
| 197 extensions | extensions/* | Max ke loader se | TODO |
| 55 skills | skills/* | max/skills/ | TODO |
| Apps (mobile/desktop) | apps/* | reference | TODO |

## 3) kun-zero (github.com/aurotrone/kun-zero @ 8a1e02c, Python, MIT) — PLUGINS donor
| Feature | Source path | Max target | Status |
|---|---|---|---|
| 50 plugins | plugins/* | max/plugins/ | TODO |
| 8 skills | skills/* | max/skills/ | TODO |
| 19 tools | tools/* | max/tools/ | TODO |
| Webui + api | webui/, api/ | reference (Max apna webui banayega) | TODO |

## 4) use-me (github.com/aurotrone/use-me @ 27d8580, Python, MIT) — BROWSER donor
| Feature | Source path | Max target | Status |
|---|---|---|---|
| 47 browser modules (full engine) | use_me/* | max/browser_engine/ | TODO |
| 6 skills | skills/* | max/skills/ | TODO |

## 5) auro-mind (github.com/aurotrone/auro-mind @ 3e53ff6, Python, MIT) — FLOWS donor
| Feature | Source path | Max target | Status |
|---|---|---|---|
| Flow engine (planning + execution flows) | app/flow/* | max/flows/ | TODO |
| Tools | app/tool/* | max/tools/ | TODO |
| MCP server | run_mcp_server.py, protocol/ | max/mcp/ | TODO |

## Port order
1. kunomax core (agent runtime + providers + gateways) — Max ki neenv
2. kun-zero plugins + auro-mind flows + use-me browser
3. aurotrone extensions/skills bridge
Har batch ka report Aarav ko source ke naam ke saath.
