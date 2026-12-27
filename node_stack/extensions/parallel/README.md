# Max Parallel Plugin

Official Max plugin for Parallel.

Install from Max:

```bash
max plugins install @max/parallel-plugin
max gateway restart
```

See <https://docs.max.ai/tools/parallel-search> for setup and configuration.

## Decisions

The plugin also registers the native decision-only model `parallel/decisions-fast`
for `decision_evaluate` contract version 2. It uses `PARALLEL_API_KEY` and the
web-grounded `/v1/decisions` endpoint, not chat completions. Supports boolean,
choice, and score questions over text/JSON state; preserves refusals and shared
citations. See the [Parallel guide](https://docs.max.ai/tools/parallel-search#decisions)
for setup, supported inputs, and billing.
