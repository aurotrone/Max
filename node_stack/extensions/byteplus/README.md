# Max BytePlus Provider

Official Max provider plugin for BytePlus model inference and Seedance
video generation.

Install from Max:

```bash
max plugins install @max/byteplus-provider
max gateway restart
```

Set `BYTEPLUS_API_KEY`, then select a `byteplus/*` or `byteplus-plan/*` model.

See <https://docs.max.ai/concepts/model-providers#byteplus-international>
for model setup and <https://docs.max.ai/tools/video-generation> for
Seedance video generation.

Video task submission and polling use headers and proxy settings from
`models.providers.byteplus.request`. Generated video downloads do not inherit
those task credentials or transport overrides.
