# @max/tokenjuice

Official Tokenjuice output compaction plugin for Max.

Tokenjuice compacts noisy Max `exec` and `bash` tool results in embedded runs and Max dynamic tools in the Codex app-server harness. Native codex-rs shell results returned to the model stay unchanged. It does not rewrite commands, rerun commands, or change exit codes.

## Install

```bash
max plugins install @max/tokenjuice
```

Restart the Gateway after installing or updating the plugin.

## Enable

```bash
max config set plugins.entries.tokenjuice.enabled true
```

Equivalent:

```bash
max plugins enable tokenjuice
```

## Docs

- https://docs.max.ai/tools/tokenjuice

## Package

- Plugin id: `tokenjuice`
- Package: `@max/tokenjuice`
- Minimum Max host: `2026.5.28`
