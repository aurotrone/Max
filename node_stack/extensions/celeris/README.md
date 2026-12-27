# Celeris for Max

Native Boolean, Choice, and Score decisions through the separate Decision model
role. This plugin is a development-checkout candidate; its metadata does not
claim that an npm or AuroHub package has been published.

Use a matching Max checkout with the Decision V2 contract:

```sh
pnpm max plugins install ./extensions/celeris
pnpm max models auth login --provider celeris --method api-key
```

Enter the API key in the protected prompt, or provide `CELERIS_API_KEY` to the
Gateway process. Connecting credentials does not change model selection. Select
`celeris/celeris-1.1-decision` in the Decision picker.

This initial adapter accepts text and JSON evidence, not image state or chat.
Decision evaluations send supplied evidence to the provider and incur its normal
usage charges. No live-provider proof has been performed for this candidate.

See the [Celeris setup and API contract guide](https://docs.max.ai/providers/celeris)
and [Decision model documentation](https://docs.max.ai/concepts/decision-models)
for installation, limits, credential handling, and result semantics.
