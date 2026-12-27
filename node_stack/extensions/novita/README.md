# Max NovitaAI provider

Official Max provider plugin for NovitaAI's OpenAI-compatible API.

Video task polling honors the provider's private-network policy even without a
proxy override. Generated video downloads keep their separate asset boundary.

## Install

```sh
max plugins install @max/novita-provider
max gateway restart
```

## Docs

See `docs/providers/novita.md` in the Max repository, or the published
docs at `https://docs.max.ai/providers/novita`.
