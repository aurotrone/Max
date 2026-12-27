# @max/comfy-provider

Official ComfyUI image, video, and music generation provider plugin for
Max.

## Install

```bash
max plugins install @max/comfy-provider
max gateway restart
```

## Configure

Local ComfyUI workflows do not require credentials. Comfy Cloud workflows use
`COMFY_API_KEY` or `COMFY_CLOUD_API_KEY`.

Full workflow, model, and provider configuration:

- https://docs.max.ai/providers/comfy

## Package

- Plugin id: `comfy`
- Package: `@max/comfy-provider`
- Minimum Max host: `2026.7.2`
