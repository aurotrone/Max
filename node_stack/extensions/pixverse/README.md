# @max/pixverse-provider

Official PixVerse video generation provider plugin for Max.

This plugin registers PixVerse as a `video_generate` provider for text-to-video and image-to-video workflows.

## Install

```bash
max plugins install @max/pixverse-provider
```

Restart the Gateway after installing or updating the plugin.

## Configure

Store your PixVerse API key in Max config or expose the supported environment variable to the Gateway. Then select PixVerse as a video generation provider.

Full setup and model/provider examples:

- https://docs.max.ai/providers/pixverse

## Package

- Plugin id: `pixverse`
- Package: `@max/pixverse-provider`
- Minimum Max host: `2026.5.26`
