# Max

Max is Aarav's personal AI agent, built by the Aurotrone team.

One agent, everything included: Telegram first, then WhatsApp and the rest;
a real brain loop, tools and skills, an independent browser, permanent
memory, and self-verification (it checks its own output before it says done).

## Status

Work in progress, built in the open. Current state:

- Telegram gateway live (long-poll, stdlib only, no heavy deps)
- Brain seam in place: routing, tools, skills, browser and memory land here
- Source verification manifests generated from every agent codebase this
  project learns from (see SOURCE-RECORD.md)

## Install

```bash
git clone https://github.com/aurotrone/Max.git
cd Max
uv sync
cp .env.example ~/.max/env   # then edit: MAX_BOT_TOKEN, MAX_OWNER_CHAT
uv run max run
```

## Layout

```
max/
  core/       brain: the agent loop and routing
  gateway/    Telegram (first channel), more channels next
  tools/      tool registry and built-ins
  memory/     permanent memory store
  skills/     absorbed skills from proven sources
  providers/  model providers, multiple APIs by design
scripts/      source verification + build helpers
tests/        unit tests
```

## License

MIT. See [LICENSE](LICENSE).
