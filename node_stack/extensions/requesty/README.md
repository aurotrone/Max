# Max Requesty Provider

Official Max provider plugin for [Requesty](https://requesty.ai), an
OpenAI-compatible router for hundreds of models behind one API key. Discovery lists
the managed policies your key can route to, addressed by bare model name.

Requesty is bundled with Max and releases together with the host. No separate
plugin installation is required.

Configure it through onboarding, with browser sign-in or an API key:

```bash
max onboard --auth-choice requesty-oauth
max onboard --auth-choice requesty-api-key
```

See <https://docs.max.ai/providers/requesty> for setup and configuration.
