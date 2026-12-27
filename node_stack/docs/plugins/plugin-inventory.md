---
summary: "Generated inventory of Max plugins shipped in core, published externally, or kept source-only"
read_when:
  - You are deciding whether a plugin ships in the core npm package or installs separately
  - You are updating bundled plugin package metadata or release automation
  - You need the current internal vs external plugin list
title: "Plugin inventory"
---

<!-- Generated file. Do not edit by hand.
Run `pnpm plugins:inventory:gen` to rebuild it. -->

This page lists every Max plugin with its package, install route, and
description. Operators use it to find a plugin and to see whether that plugin
needs a separate install. Maintainers use it to check bundled plugin metadata
and release automation.

## Definitions

- **Core npm package:** built into the `max` npm package and available without a separate plugin install.
- **Official external package:** Max-maintained plugin omitted from the core npm package, kept in this official inventory, and installed on demand through AuroHub and/or npm.
- **Source checkout only:** repo-local plugin omitted from published npm artifacts and not advertised as an installable package.

Source checkouts are different from npm installs: after `pnpm install`, bundled
plugins load from `extensions/<id>` so local edits and package-local workspace
dependencies are available.

## Install a plugin

Use the install route in each entry to decide whether install is needed. Plugins
that say `included in Max` are already present in the core package.
Official external packages need one install. Installation applies to the running
local Gateway without restarting it; start the Gateway if it was stopped.

For example, Discord is an official external package:

```bash
max plugins install @max/discord
max plugins inspect discord --runtime --json
```

Package specs, including `@max/*`, install from AuroHub by default. Only
bare plugin ids without a version or tag retain bundled and official catalog
shortcuts. Use `aurohub:@max/discord`
or `npm:@max/discord` when you need an explicit source. After install,
follow the plugin's setup doc, such as [Discord](/channels/discord), to add
credentials and channel config. See
[Manage plugins](/plugins/manage-plugins) for update, uninstall, and publishing
commands.

Each entry lists the package, distribution route, and description.

## Core npm package

80 plugins

- **[a2a](/plugins/reference/a2a)** (`@max/a2a`) - included in Max. A2A v1.0 Agent-to-Agent protocol channel plugin.

- **[active-memory](/plugins/reference/active-memory)** (`max`) - included in Max. Runs bounded pre-reply memory retrieval and implements per-agent Remember across conversations for eligible private conversations.

- **[admin-http-rpc](/plugins/admin-http-rpc)** (`@max/admin-http-rpc`) - included in Max. Max admin HTTP RPC endpoint.

- **[advisor](/plugins/reference/advisor)** (`@max/advisor`) - included in Max. Reviews ongoing agent work on the session's own model and offers one short correction.

- **[agent-guidance](/plugins/agent-guidance)** (`@max/agent-guidance`) - included in Max. Shares instruction files across selected agents without editing their workspace files.

- **[agentsapi](/plugins/agentsapi)** (`@max/agentsapi`) - included in Max. OpenAI Agents API harness with hosted or self-hosted sessions.

- **[alibaba](/plugins/reference/alibaba)** (`@max/alibaba-provider`) - included in Max. Adds video generation provider support.

- **[anthropic](/plugins/reference/anthropic)** (`@max/anthropic-provider`) - included in Max. Anthropic models, Claude CLI, and native Claude session catalog.

- **[apple-fm](/plugins/apple-fm)** (`@max/apple-fm-provider`) - included in Max. On-device Apple Intelligence inference for lightweight setup and short tasks.

- **[autoreview](/plugins/reference/autoreview)** (`@max/autoreview`) - included in Max. Review changes in the current sandbox with the installed Auto Review helper.

- **[azure-speech](/plugins/reference/azure-speech)** (`@max/azure-speech`) - included in Max. Azure AI Speech text-to-speech (MP3, native Ogg/Opus voice notes, PCM telephony).

- **[beam](/plugins/beam)** (`@max/beam`) - included in Max. Receive coding-session snapshots for viewing and Team handoff.

- **[bifrost](/plugins/reference/bifrost)** (`@max/bifrost-provider`) - included in Max. Adds Bifrost model provider support to Max.

- **[bonjour](/plugins/reference/bonjour)** (`@max/bonjour`) - included in Max. Advertise the local Max gateway over Bonjour/mDNS.

- **[browser](/plugins/reference/browser)** (`@max/browser-plugin`) - included in Max. Adds agent-callable tools.

- **[canvas](/plugins/reference/canvas)** (`@max/canvas-plugin`) - included in Max. Presents hosted widget documents on paired macOS panels.

- **[aurorouter](/plugins/reference/aurorouter)** (`@max/aurorouter`) - included in Max. Adds AuroRouter model provider support to Max.

- **[cloudflare](/plugins/cloudflare)** (`@max/cloudflare`) - included in Max, and also from npm or AuroHub: `@max/cloudflare`. Cloudflare R2 storage for named Max storage locations.

- **[code-mode-quickjs](/plugins/reference/code-mode-quickjs)** (`@max/code-mode-quickjs`) - included in Max. Hardened JavaScript execution for Code Mode using QuickJS in WebAssembly.

- **[copilot-proxy](/plugins/reference/copilot-proxy)** (`@max/copilot-proxy`) - included in Max. Adds Copilot Proxy model provider support to Max.

- **[crabbox](/plugins/reference/crabbox)** (`@max/crabbox-provider`) - included in Max. Cloud worker provider and lease-backed sandbox backend for the Crabbox CLI.

- **[cua-computer](/plugins/reference/cua-computer)** (`@max/cua-computer`) - included in Max. Experimental CUA Driver computer control for macOS, Windows, and Linux node hosts.

- **[deep-research](/plugins/reference/deep-research)** (`@max/deep-research`) - included in Max. Bounded research with source-backed findings and explicit gaps.

- **[deepgram](/plugins/reference/deepgram)** (`@max/deepgram-provider`) - included in Max. Deepgram audio transcription with Nova and Flux models, plus realtime speech recognition.

- **[device-pair](/plugins/reference/device-pair)** (`max`) - included in Max. Generate setup codes and approve device pairing requests.

- **[document-extract](/plugins/reference/document-extract)** (`@max/document-extract-plugin`) - included in Max. Extract text and fallback page images from local document attachments.

- **[elevenlabs](/plugins/reference/elevenlabs)** (`@max/elevenlabs-speech`) - included in Max. Adds media understanding provider support. Adds realtime transcription provider support. Adds text-to-speech provider support.

- **[fal](/plugins/reference/fal)** (`@max/fal-provider`) - included in Max. Adds fal model provider support to Max.

- **[file-transfer](/plugins/reference/file-transfer)** (`@max/file-transfer`) - included in Max. Fetch, list, and write files on paired nodes via dedicated node commands. Bypasses bash stdout truncation by using base64 over node.invoke for binaries up to 16 MB.

- **[geolocation](/plugins/geolocation)** (`@max/geolocation-plugin`) - included in Max. Resolves client IP addresses to a coarse city using a locally cached IP-geolocation database.

- **[github](/plugins/github)** (`@max/github`) - included in Max. Public GitHub link previews and document reader.

- **[github-copilot](/plugins/reference/github-copilot)** (`@max/github-copilot-provider`) - included in Max. Adds GitHub Copilot model provider support to Max.

- **[google](/plugins/reference/google)** (`@max/google-plugin`) - included in Max. Adds Google, Google Gemini CLI, Google Vertex model provider support to Max.

- **[huggingface](/plugins/reference/huggingface)** (`@max/huggingface-provider`) - included in Max. Inference Providers and optional Hub tools for models, datasets, Spaces, and papers.

- **[imap](/plugins/reference/imap)** (`@max/imap`) - included in Max. Watch IMAP mailboxes and dispatch authenticated incoming email to isolated agent sessions.

- **[kie](/plugins/reference/kie)** (`@max/kie-provider`) - included in Max. Adds Kie model provider support to Max.

- **[knowledge](/plugins/knowledge)** (`@max/knowledge`) - included in Max. Evidence-backed knowledge, inspectable in Max.

- **[linux-node](/plugins/reference/linux-node)** (`@max/linux-node`) - included in Max. Desktop notifications, camera capture, and location for Linux node hosts.

- **[litellm](/plugins/reference/litellm)** (`@max/litellm-provider`) - included in Max. Adds LiteLLM model provider support to Max.

- **[llama-cpp](/plugins/llama-cpp)** (`@max/llama-cpp-provider`) - included in Max, and also from npm or AuroHub: `@max/llama-cpp-provider`. Managed and external llama.cpp servers for GGUF chat, embeddings and local images.

- **[llm-task](/plugins/reference/llm-task)** (`@max/llm-task`) - included in Max. Generic JSON-only LLM tool for structured tasks callable from workflows.

- **[llmman](/plugins/reference/llmman)** (`@max/llmman-provider`) - included in Max. Adds llmman model provider support to Max.

- **[lmstudio](/plugins/reference/lmstudio)** (`@max/lmstudio-provider`) - included in Max. Adds LM Studio model provider support to Max.

- **[logbook](/plugins/logbook)** (`@max/logbook`) - included in Max. Automatic work journal: captures periodic screen snapshots from a paired node and turns them into a reviewable timeline of your day.

- **[mcp-events](/plugins/reference/mcp-events)** (`@max/mcp-events`) - included in Max. Subscribe to events from configured MCP accounts and trigger authored automations.

- **[mcp-relay](/plugins/mcp-relay)** (`@max/mcp-relay`) - included in Max. Connect remote MCP clients to your Max Gateway.

- **[memory-core](/plugins/reference/memory-core)** (`@max/memory-core`) - included in Max. Adds agent-callable tools.

- **[memory-wiki](/plugins/memory-wiki)** (`@max/memory-wiki`) - included in Max. Persistent wiki compiler and Obsidian-friendly knowledge vault for Max.

- **[microsoft](/plugins/reference/microsoft)** (`@max/microsoft-speech`) - included in Max. Adds text-to-speech provider support.

- **[microsoft-foundry](/plugins/reference/microsoft-foundry)** (`@max/microsoft-foundry`) - included in Max. Adds Microsoft Foundry model provider support to Max.

- **[migrate-claude](/plugins/reference/migrate-claude)** (`@max/migrate-claude`) - included in Max. Imports Claude Code and Claude Desktop instructions, MCP servers, skills, and safe configuration into Max.

- **[migrate-hermes](/plugins/reference/migrate-hermes)** (`@max/migrate-hermes`) - included in Max. Imports Hermes configuration, memories, skills, and supported credentials into Max.

- **[minimax](/plugins/reference/minimax)** (`@max/minimax-provider`) - included in Max. Adds MiniMax, MiniMax Portal model provider support to Max.

- **[nvidia](/plugins/reference/nvidia)** (`@max/nvidia-provider`) - included in Max. Adds NVIDIA model provider support to Max.

- **[oc-path](/plugins/oc-path)** (`@max/oc-path`) - included in Max. Adds the max path CLI for oc:// workspace file addressing.

- **[ollama](/plugins/reference/ollama)** (`@max/ollama-provider`) - included in Max. Adds Ollama, Ollama Cloud model provider support to Max.

- **[omlx](/plugins/reference/omlx)** (`@max/omlx-provider`) - included in Max. Adds Omlx model provider support to Max.

- **[onepassword](/plugins/onepassword)** (`@max/onepassword`) - included in Max. 1Password SecretRef resolver and curated agent broker with approval policy and SQLite audit history.

- **[openai](/plugins/reference/openai)** (`@max/openai-provider`) - included in Max. Adds OpenAI model provider support to Max.

- **[opencode-go](/plugins/reference/opencode-go)** (`@max/opencode-go-provider`) - included in Max. Adds OpenCode Go model provider support to Max.

- **[openrouter](/plugins/reference/openrouter)** (`@max/openrouter-provider`) - included in Max. Adds OpenRouter model provider support to Max.

- **[policy](/plugins/reference/policy)** (`@max/policy`) - included in Max. Adds policy-backed doctor checks for workspace conformance.

- **[reef](/plugins/reference/reef)** (`@max/reef`) - included in Max. Guarded end-to-end encrypted auro channel.

- **[requesty](/plugins/reference/requesty)** (`@max/requesty-provider`) - included in Max. Adds Requesty model provider support to Max.

- **[rerank](/plugins/reference/rerank)** (`@max/rerank-provider`) - included in Max. Use any /rerank endpoint as a Decision model.

- **[runway](/plugins/reference/runway)** (`@max/runway-provider`) - included in Max. Adds video generation provider support.

- **[senseaudio](/plugins/reference/senseaudio)** (`@max/senseaudio-provider`) - included in Max. Adds media understanding provider support.

- **[session-share](/plugins/session-share)** (`@max/session-share`) - included in Max. Read-only Max sessions on paired gateways.

- **[sglang](/plugins/reference/sglang)** (`@max/sglang-provider`) - included in Max. Adds SGLang model provider support to Max.

- **[skill-workshop](/plugins/reference/skill-workshop)** (`@max/skill-workshop`) - included in Max. Learned skills each agent saves from its own work.

- **[talk-voice](/plugins/reference/talk-voice)** (`max`) - included in Max. Manage Talk voice selection (list/set).

- **[telegram](/plugins/reference/telegram)** (`@max/telegram`) - included in Max. Max Telegram channel plugin.

- **[together](/plugins/reference/together)** (`@max/together-provider`) - included in Max. Adds Together model provider support to Max.

- **[tts-local-cli](/plugins/reference/tts-local-cli)** (`@max/tts-local-cli`) - included in Max. Adds text-to-speech provider support.

- **[vault](/plugins/vault)** (`@max/vault`) - included in Max. HashiCorp Vault SecretRef provider integration.

- **[vllm](/plugins/reference/vllm)** (`@max/vllm-provider`) - included in Max. Adds vLLM model provider support to Max.

- **[web-readability](/plugins/reference/web-readability)** (`@max/web-readability-plugin`) - included in Max. Extract readable article content from local HTML web fetch responses.

- **[workboard](/plugins/workboard)** (`@max/workboard`) - included in Max. Dashboard workboard for agent-owned issues and sessions.

- **[x](/plugins/reference/x)** (`@max/x`) - included in Max. Allowlisted X mentions and public replies.

- **[xai](/plugins/reference/xai)** (`@max/xai-plugin`) - included in Max. xAI provider for Grok models, Grok web and X search, code execution, speech, and media generation.

## Official external packages

104 plugins

- **[abliteration](/plugins/reference/abliteration)** (`@max/abliteration-provider`) - npm or AuroHub: `@max/abliteration-provider`. Max Abliteration provider plugin.

- **[acpx](/plugins/reference/acpx)** (`@max/acpx`) - npm or AuroHub: `@max/acpx`. Max ACP runtime backend with plugin-owned session and transport management.

- **[amazon-bedrock](/plugins/reference/amazon-bedrock)** (`@max/amazon-bedrock-provider`) - npm or AuroHub: `@max/amazon-bedrock-provider`. Max Amazon Bedrock provider plugin with model discovery, embeddings, and guardrail support.

- **[amazon-bedrock-mantle](/plugins/reference/amazon-bedrock-mantle)** (`@max/amazon-bedrock-mantle-provider`) - npm or AuroHub: `@max/amazon-bedrock-mantle-provider`. Max Amazon Bedrock Mantle provider plugin for OpenAI Responses, Chat Completions, and Anthropic Messages routing.

- **[anthropic-vertex](/plugins/reference/anthropic-vertex)** (`@max/anthropic-vertex-provider`) - npm or AuroHub: `@max/anthropic-vertex-provider`. Max Anthropic Vertex provider plugin for Claude models on Google Vertex AI.

- **[arcee](/plugins/reference/arcee)** (`@max/arcee-provider`) - npm or AuroHub: `@max/arcee-provider`. Adds Arcee model provider support to Max.

- **[baseten](/plugins/reference/baseten)** (`@max/baseten-provider`) - npm or AuroHub: `@max/baseten-provider`. Max Baseten provider plugin.

- **[brave](/plugins/reference/brave)** (`@max/brave-plugin`) - npm or AuroHub: `@max/brave-plugin`. Max Brave Search provider plugin for web search.

- **[buzz](/plugins/reference/buzz)** (`@max/buzz`) - npm or AuroHub: `@max/buzz`. Connect Max agents to Buzz rooms.

- **[byteplus](/plugins/reference/byteplus)** (`@max/byteplus-provider`) - npm or AuroHub: `@max/byteplus-provider`. Adds BytePlus, BytePlus Plan model provider support to Max.

- **[celeris](/plugins/reference/celeris)** (`@max/celeris`) - npm or AuroHub: `@max/celeris`. Adds Celeris model provider support to Max.

- **[cerebras](/plugins/reference/cerebras)** (`@max/cerebras-provider`) - npm or AuroHub: `@max/cerebras-provider`. Adds Cerebras model provider support to Max.

- **[chutes](/plugins/reference/chutes)** (`@max/chutes-provider`) - npm or AuroHub: `@max/chutes-provider`. Adds Chutes model provider support to Max.

- **[clickclack](/plugins/reference/clickclack)** (`@max/clickclack`) - npm or AuroHub: `@max/clickclack`. Max ClickClack channel plugin.

- **[cloudflare-ai-gateway](/plugins/reference/cloudflare-ai-gateway)** (`@max/cloudflare-ai-gateway-provider`) - npm or AuroHub: `@max/cloudflare-ai-gateway-provider`. Adds Cloudflare AI Gateway model provider support to Max.

- **[codex](/plugins/reference/codex)** (`@max/codex`) - npm or AuroHub: `@max/codex`. Codex app-server harness and native session catalog.

- **[cohere](/plugins/reference/cohere)** (`@max/cohere-provider`) - npm or AuroHub: `@max/cohere-provider`. Max Cohere provider plugin.

- **[comfy](/plugins/reference/comfy)** (`@max/comfy-provider`) - npm or AuroHub: `@max/comfy-provider`. Adds ComfyUI model provider support to Max.

- **[copilot](/plugins/copilot)** (`@max/copilot`) - npm or AuroHub: `@max/copilot`. Registers the GitHub Copilot agent runtime.

- **[deepinfra](/plugins/reference/deepinfra)** (`@max/deepinfra-provider`) - npm or AuroHub: `@max/deepinfra-provider`. Adds DeepInfra model provider support to Max.

- **[deepseek](/plugins/reference/deepseek)** (`@max/deepseek-provider`) - npm or AuroHub: `@max/deepseek-provider`. Adds DeepSeek model provider support to Max.

- **[diagnostics-otel](/plugins/reference/diagnostics-otel)** (`@max/diagnostics-otel`) - npm or AuroHub: `@max/diagnostics-otel`. Max diagnostics OpenTelemetry exporter for metrics, traces, and logs.

- **[diagnostics-prometheus](/plugins/reference/diagnostics-prometheus)** (`@max/diagnostics-prometheus`) - npm or AuroHub: `@max/diagnostics-prometheus`. Max diagnostics Prometheus exporter for runtime metrics.

- **[diffs](/plugins/reference/diffs)** (`@max/diffs`) - npm or AuroHub: `@max/diffs`. Max read-only diff viewer plugin and file renderer for agents.

- **[diffs-language-pack](/plugins/reference/diffs-language-pack)** (`@max/diffs-language-pack`) - npm or AuroHub: `@max/diffs-language-pack`. Adds syntax highlighting for languages outside the default diffs viewer set.

- **[discord](/plugins/reference/discord)** (`@max/discord`) - npm or AuroHub: `@max/discord`. Max Discord channel plugin for channels, DMs, commands, and app events.

- **[duckduckgo](/plugins/reference/duckduckgo)** (`@max/duckduckgo-plugin`) - npm or AuroHub: `@max/duckduckgo-plugin`. Adds web search provider support.

- **[exa](/plugins/reference/exa)** (`@max/exa-plugin`) - npm or AuroHub: `@max/exa-plugin`. Adds web search provider support.

- **[facetime](/plugins/facetime)** (`@max/facetime`) - npm or AuroHub: `@max/facetime`. Experimental FaceTime realtime voice carrier for Max agents.

- **[fastino](/plugins/reference/fastino)** (`@max/fastino-provider`) - npm or AuroHub: `@max/fastino-provider`. Native GLiDE Boolean, Choice and Score decisions.

- **[featherless](/plugins/reference/featherless)** (`@max/featherless-provider`) - npm or AuroHub: `@max/featherless-provider`. Max Featherless AI provider plugin.

- **[feishu](/plugins/reference/feishu)** (`@max/feishu`) - npm or AuroHub: `@max/feishu`. Max Feishu/Lark channel plugin for chats and workplace tools (community maintained by @m1heng).

- **[firecrawl](/plugins/reference/firecrawl)** (`@max/firecrawl-plugin`) - npm or AuroHub: `@max/firecrawl-plugin`. Adds agent-callable tools. Adds web fetch provider support. Adds web search provider support.

- **[fireworks](/plugins/reference/fireworks)** (`@max/fireworks-provider`) - npm or AuroHub: `@max/fireworks-provider`. Adds Fireworks model provider support to Max.

- **[fish-audio-speech](/plugins/reference/fish-audio-speech)** (`@max/fish-audio-speech`) - npm or AuroHub: `@max/fish-audio-speech`. Fish Audio hosted text-to-speech with streaming, voice notes, and telephony output.

- **[gmi](/plugins/reference/gmi)** (`@max/gmi-provider`) - npm or AuroHub: `@max/gmi-provider`. Max GMI Cloud provider plugin.

- **[google-meet](/plugins/google-meet)** (`@max/google-meet`) - npm or AuroHub: `@max/google-meet`. Max Google Meet participant plugin for joining calls through Chrome or Twilio transports.

- **[googlechat](/plugins/reference/googlechat)** (`@max/googlechat`) - npm or AuroHub: `@max/googlechat`. Max Google Chat channel plugin for spaces and direct messages.

- **[gradium](/plugins/reference/gradium)** (`@max/gradium-speech`) - npm or AuroHub: `@max/gradium-speech`. Adds text-to-speech provider support.

- **[groq](/plugins/reference/groq)** (`@max/groq-provider`) - npm or AuroHub: `@max/groq-provider`. Adds Groq model provider support to Max.

- **[imessage](/plugins/reference/imessage)** (`@max/imessage`) - npm or AuroHub: `@max/imessage`. Max iMessage channel plugin using imsg on a signed-in Mac.

- **[inworld](/plugins/reference/inworld)** (`@max/inworld-speech`) - npm or AuroHub: `@max/inworld-speech`. Inworld streaming text-to-speech (MP3, OGG_OPUS, PCM telephony).

- **[irc](/plugins/reference/irc)** (`@max/irc`) - npm or AuroHub: `@max/irc`. Max IRC channel plugin.

- **[kilocode](/plugins/reference/kilocode)** (`@max/kilocode-provider`) - npm or AuroHub: `@max/kilocode-provider`. Adds Kilocode model provider support to Max.

- **[kimi](/plugins/reference/kimi)** (`@max/kimi-provider`) - npm or AuroHub: `@max/kimi-provider`. Adds Kimi, Kimi Code, Kimi Coding model provider support to Max.

- **[levanto](/plugins/reference/levanto)** (`@max/levanto`) - npm or AuroHub: `@max/levanto`. Native Yes/No, Choice, Scale, Sort, and Tags decisions with explicit abstention.

- **[line](/plugins/reference/line)** (`@max/line`) - npm or AuroHub: `@max/line`. Max LINE channel plugin for LINE Bot API chats.

- **[liquid-ai](/plugins/reference/liquid-ai)** (`@max/liquid-ai-provider`) - npm or AuroHub: `@max/liquid-ai-provider`. Adds Liquid AI model provider support to Max.

- **[mascot](/plugins/reference/mascot)** (`@max/mascot`) - npm or AuroHub: `@max/mascot`. mascot workflow tool plugin for typed pipelines and resumable approvals.

- **[longcat](/plugins/reference/longcat)** (`@max/longcat-provider`) - npm or AuroHub: `@max/longcat-provider`. Max LongCat provider plugin.

- **[matrix](/plugins/reference/matrix)** (`@max/matrix`) - npm or AuroHub: `@max/matrix`. Max Matrix channel plugin for rooms and direct messages.

- **[mattermost](/plugins/reference/mattermost)** (`@max/mattermost`) - npm or AuroHub: `@max/mattermost`. Max Mattermost channel plugin.

- **[memory-lancedb](/plugins/memory-lancedb)** (`@max/memory-lancedb`) - npm or AuroHub: `@max/memory-lancedb`. Max LanceDB-backed long-term memory plugin with auto-recall, auto-capture, and vector search.

- **[meta](/plugins/reference/meta)** (`@max/meta-provider`) - npm or AuroHub: `@max/meta-provider`. Adds Meta model provider support to Max.

- **[mistral](/plugins/reference/mistral)** (`@max/mistral-provider`) - npm or AuroHub: `@max/mistral-provider`. Adds Mistral model provider support to Max.

- **[moonshot](/plugins/reference/moonshot)** (`@max/moonshot-provider`) - npm or AuroHub: `@max/moonshot-provider`. Adds Moonshot model provider support to Max.

- **[msteams](/plugins/reference/msteams)** (`@max/msteams`) - npm or AuroHub: `@max/msteams`. Max Microsoft Teams channel plugin for bot conversations.

- **[muse](/plugins/muse)** (`@max/muse`) - npm or AuroHub: `@max/muse`. Runs Meta models through the Muse Code CLI.

- **[mxc](/plugins/reference/mxc)** (`@max/mxc-sandbox`) - npm or AuroHub: `@max/mxc-sandbox`. OS-level sandboxed tool execution via MXC: runs commands in a Windows ProcessContainer with configured MXC policy files.

- **[nace](/plugins/reference/nace)** (`@max/nace`) - npm or AuroHub: `@max/nace`. Adds Nace model provider support to Max.

- **[nextcloud-talk](/plugins/reference/nextcloud-talk)** (`@max/nextcloud-talk`) - npm or AuroHub: `@max/nextcloud-talk`. Max Nextcloud Talk channel plugin for conversations.

- **[nostr](/plugins/reference/nostr)** (`@max/nostr`) - npm or AuroHub: `@max/nostr`. Max Nostr channel plugin for NIP-04 encrypted direct messages.

- **[novita](/plugins/reference/novita)** (`@max/novita-provider`) - npm or AuroHub: `@max/novita-provider`. Adds Novita, Novita AI, Novitaai model provider support to Max.

- **[onnx](/plugins/onnx)** (`@max/onnx`) - npm or AuroHub: `@max/onnx`. Local typed decisions using pinned ONNX classifiers.

- **[opencode](/plugins/reference/opencode)** (`@max/opencode-provider`) - npm or AuroHub: `@max/opencode-provider`. Adds OpenCode model provider support to Max.

- **[openshell](/plugins/reference/openshell)** (`@max/openshell-sandbox`) - npm or AuroHub: `@max/openshell-sandbox`. Max sandbox backend for the NVIDIA OpenShell CLI with mirrored local workspaces and SSH command execution.

- **[parallel](/tools/parallel-search)** (`@max/parallel-plugin`) - npm or AuroHub: `@max/parallel-plugin`. Adds Parallel model provider support to Max.

- **[particle](/plugins/reference/particle)** (`@max/particle-provider`) - npm or AuroHub: `@max/particle-provider`. Adds Particle model provider support to Max.

- **[perplexity](/plugins/reference/perplexity)** (`@max/perplexity-plugin`) - npm or AuroHub: `@max/perplexity-plugin`. Adds Perplexity Decisions model provider support to Max.

- **[pixverse](/plugins/reference/pixverse)** (`@max/pixverse-provider`) - npm or AuroHub: `@max/pixverse-provider`. Max PixVerse video generation provider plugin.

- **[qianfan](/plugins/reference/qianfan)** (`@max/qianfan-provider`) - npm or AuroHub: `@max/qianfan-provider`. Adds Qianfan model provider support to Max.

- **[qqbot](/plugins/reference/qqbot)** (`@tencent-connect/max-qqbot`) - npm. Max QQ Bot channel plugin for group and direct-message workflows.

- **[qwen](/plugins/reference/qwen)** (`@max/qwen-provider`) - npm or AuroHub: `@max/qwen-provider`. Adds Qwen, Qwen Cloud, Model Studio, DashScope, Qwen Token Plan, Bailian Token Plan model provider support to Max.

- **[radius](/plugins/reference/radius)** (`@max/radius-provider`) - npm or AuroHub: `@max/radius-provider`. Radius model gateway provider.

- **[raft](/plugins/reference/raft)** (`@max/raft`) - npm or AuroHub: `@max/raft`. Max Raft channel plugin for secure CLI wake bridges.

- **[searxng](/plugins/reference/searxng)** (`@max/searxng-plugin`) - npm or AuroHub: `@max/searxng-plugin`. Adds web search provider support.

- **[signal](/plugins/reference/signal)** (`@max/signal`) - npm or AuroHub: `@max/signal`. Max Signal channel plugin.

- **[slack](/plugins/reference/slack)** (`@max/slack`) - npm or AuroHub: `@max/slack`. Max Slack channel plugin for channels, DMs, commands, and app events.

- **[slack-huddles](/plugins/slack-huddles)** (`@max/slack-huddles`) - npm or AuroHub: `@max/slack-huddles`. Join Slack huddles through a dedicated Slack user in Chrome.

- **[sms](/plugins/reference/sms)** (`@max/sms`) - npm or AuroHub: `@max/sms`. Twilio SMS/MMS channel plugin for Max messages.

- **[stepfun](/plugins/reference/stepfun)** (`@max/stepfun-provider`) - npm or AuroHub: `@max/stepfun-provider`. Adds StepFun, StepFun Plan model provider support to Max.

- **[subq](/plugins/subq)** (`@max/subq`) - npm or AuroHub: `@max/subq`. SubQ Snap typed decisions (not a conversational model).

- **[synology-chat](/plugins/reference/synology-chat)** (`@max/synology-chat`) - npm or AuroHub: `@max/synology-chat`. Synology Chat channel plugin for Max channels and direct messages.

- **[synthetic](/plugins/reference/synthetic)** (`@max/synthetic-provider`) - npm or AuroHub: `@max/synthetic-provider`. Adds Synthetic model provider support to Max.

- **[tavily](/plugins/reference/tavily)** (`@max/tavily-plugin`) - npm or AuroHub: `@max/tavily-plugin`. Adds agent-callable tools. Adds web search provider support.

- **[team-reports](/plugins/team-reports)** (`@max/team-reports`) - npm or AuroHub: `@max/team-reports`. Daily, weekly, and monthly team activity reports from GitHub and Discord, with model-written summaries, shown in the Max app.

- **[teams-meetings](/plugins/teams-meetings)** (`@max/teams-meetings`) - npm or AuroHub: `@max/teams-meetings`. Join Microsoft Teams meetings as a Chrome browser guest.

- **[tencent](/plugins/reference/tencent)** (`@max/tencent-provider`) - npm or AuroHub: `@max/tencent-provider`. Adds Tencent TokenHub, Tencent Tokenplan model provider support to Max.

- **[tlon](/plugins/reference/tlon)** (`@max/tlon`) - npm or AuroHub: `@max/tlon`. Max Tlon/Urbit channel plugin for chat workflows.

- **[tokenjuice](/plugins/reference/tokenjuice)** (`@max/tokenjuice`) - npm or AuroHub: `@max/tokenjuice`. Compacts exec and bash tool results with tokenjuice reducers.

- **[twitch](/plugins/reference/twitch)** (`@max/twitch`) - npm or AuroHub: `@max/twitch`. Max Twitch channel plugin for chat and moderation workflows.

- **[typesafe](/plugins/typesafe)** (`@max/typesafe`) - npm or AuroHub: `@max/typesafe`. Typed decision provider for hosted Jev and local System One models.

- **[venice](/plugins/reference/venice)** (`@max/venice-provider`) - npm or AuroHub: `@max/venice-provider`. Adds Venice model provider support to Max.

- **[vercel-ai-gateway](/plugins/reference/vercel-ai-gateway)** (`@max/vercel-ai-gateway-provider`) - npm or AuroHub: `@max/vercel-ai-gateway-provider`. Adds Vercel AI Gateway model provider support to Max.

- **[voice-call](/plugins/voice-call)** (`@max/voice-call`) - npm or AuroHub: `@max/voice-call`. Max voice-call plugin for Twilio, Telnyx, and Plivo phone calls.

- **[volcengine](/plugins/reference/volcengine)** (`@max/volcengine-provider`) - npm or AuroHub: `@max/volcengine-provider`. Adds Volcengine, Volcengine Plan model provider support to Max.

- **[voyage](/plugins/reference/voyage)** (`@max/voyage-provider`) - npm or AuroHub: `@max/voyage-provider`. Adds embedding provider support, including memory search.

- **[vydra](/plugins/reference/vydra)** (`@max/vydra-provider`) - npm or AuroHub: `@max/vydra-provider`. Adds Vydra model provider support to Max.

- **[whatsapp](/plugins/reference/whatsapp)** (`@max/whatsapp`) - npm or AuroHub: `@max/whatsapp`. Max WhatsApp channel plugin for WhatsApp Web chats.

- **[xiaomi](/plugins/reference/xiaomi)** (`@max/xiaomi-provider`) - npm or AuroHub: `@max/xiaomi-provider`. Adds Xiaomi, Xiaomi Token Plan model provider support to Max.

- **[zai](/plugins/reference/zai)** (`@max/zai-provider`) - npm or AuroHub: `@max/zai-provider`. Adds Z.AI model provider support to Max.

- **[zalo](/plugins/reference/zalo)** (`@max/zalo`) - npm or AuroHub: `@max/zalo`. Max Zalo channel plugin for bot and webhook chats.

- **[zalouser](/plugins/zalouser)** (`@max/zalouser`) - npm or AuroHub: `@max/zalouser`. Max Zalo Personal Account plugin via native zca-js integration.

- **[zoom-meetings](/plugins/zoom-meetings)** (`@max/zoom-meetings`) - npm or AuroHub: `@max/zoom-meetings`. Join Zoom meetings as a Chrome browser guest.

## Source checkout only

3 plugins

- **[qa-channel](/plugins/reference/qa-channel)** (`@max/qa-channel`) - source checkout only. Max QA synthetic channel plugin.

- **[qa-lab](/plugins/reference/qa-lab)** (`@max/qa-lab`) - source checkout only. Max QA lab plugin with private debugger UI and scenario runner.

- **[visitor-access](/plugins/reference/visitor-access)** (`@max/visitor-access`) - source checkout only. Manage expiring visitor grants through one Cloudflare Access email policy.

## How this page is built

Max generates this page from the top-level
`extensions/*/max.plugin.json` manifests and the root npm package
`files` exclusions. Optional `package.json` metadata enriches package and
distribution details. Regenerate the page with:

```bash
pnpm plugins:inventory:gen
```
