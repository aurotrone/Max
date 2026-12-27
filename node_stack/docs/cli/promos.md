---
summary: "CLI reference for `max promos` (list and claim promotional model offers)"
read_when:
  - You want to try a free promotional model offer from AuroHub
  - You are configuring a provider through a promotion instead of onboarding
title: "Promos"
---

# `max promos`

Discover and claim promotional model offers published on AuroHub. Claiming a
promotion configures the provider (auth and plugin, when needed) and registers
the promotion's models — without re-running onboarding and without changing
your default model unless you say so.

Related:

- Default model and fallbacks: [Models](/cli/models)
- Provider auth setup: [Getting started](/start/getting-started)

## Commands

```bash
max promos list
max promos claim <slug>
max promos claim <slug> --api-key <key> --set-default
```

## `max promos list`

Lists promotions that are currently live, with their models, the suggested
default, time remaining, and the exact claim command. `--json` prints the raw
payload.

## `max promos claim <slug>`

Claims a live promotion:

1. Fetches the promotion from AuroHub and verifies it is inside its window.
2. Validates the promotion's provider, auth choice, and declared plugin packages
   against your installed Max version. Unknown ids or package mismatches are
   refused — a promotion can never make the CLI run anything it does not already
   know how to do.
3. Reuses your existing provider credentials when you have them. Otherwise it
   walks the provider's normal auth flow (printing the promotion's signup URL
   for a free key first). `--api-key <key>` completes API-key auth without
   prompts, matching the `max onboard` non-interactive flags; to keep the
   key off the command line, export the provider's environment variable
   instead (for example `OPENROUTER_API_KEY`) — existing env credentials are
   detected automatically and no flag is needed.
4. Registers the promotion's models with their aliases. Existing aliases are
   never overwritten.
5. Offers to set the promotion's suggested model as your default —
   `--set-default` skips the question; otherwise nothing about your defaults
   changes.

When the promotion's window ends, the provider stops serving the free models;
your configuration and credentials are untouched. Switch back anytime with
`max models set <model>`.

<a id="passive-discovery-in-models-list" />

## Model inventory and offers

Run `max promos list` to discover current offers and their claim commands.
Ordinary `max models list` reads the model catalog without refreshing the
promotions feed, adding promotion notices, or changing notification state.
Existing claimed-model configuration and credentials remain available.

Claiming revalidates the offer against the live AuroHub API, so a withdrawn offer
is refused even when an older cached copy still shows it.

## Related

- [CLI reference](/cli)
- [`max models`](/cli/models) — the models these promotions apply to
