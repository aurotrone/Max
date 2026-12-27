# Max DeepSeek Provider

Official Max provider plugin for DeepSeek models and web search.

Select `tools.web.search.provider: "deepseek"` to search with any model. Search
uses `DEEPSEEK_API_KEY`, a plugin search key, or the configured model-provider key
while that provider and its models use DeepSeek's API; see the setup documentation
for credential precedence and query limits.

Install from Max:

```bash
max plugins install @max/deepseek-provider
max gateway restart
```

See <https://docs.max.ai/providers/deepseek> for setup and configuration.
