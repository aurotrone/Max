# Source record

Verified: 2026-12-27T10:56:02+00:00 UTC. Each row is a fresh read of the local clone, not a cached claim.

| source | origin | HEAD | files | size | LICENSE |
|---|---|---|---|---|---|
| agent-zero | https://github.com/agent0ai/agent-zero | `a6e41ca5330a` | 3368 | 84M | yes |
| aurotrone | https://github.com/aurotrone/aurotrone | `b5b74627d98a` | 70048 | 1.1G | yes |
| browser-use | https://github.com/browser-use/browser-use | `fb2d8d0d31b2` | 144 | 4.7M | yes |
| deepseek-harness | https://github.com/deepseek-ai/deepseek-harness | `a27af8b2726e` | 26549 | 278M | yes |
| kunomax | https://github.com/aaravjaat72-hash/kunomax | `5b6a99a7e61d` | 32823 | 451M | yes |

Provenance and absorption rules live in the owner record; nothing here links Max's name to any upstream brand.

## License audit (2026-12-27)

All five source crates are MIT at their base. A keyword scan (AGPL, PolyForm,
Affero, SSPL, EUPL) across all five subtrees found no license grant of those
families; the only genuine hit is a documentation note about the Lightpanda
browser engine (adapter MIT, engine AGPL and not vendored here). The rest were
false positives from identifiers like "sourceUpload" (EUPL substring) and test
fixtures. Attribution for the MIT sources lives in THIRD_PARTY_NOTICES.md.
