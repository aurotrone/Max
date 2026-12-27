---
sidebar_position: 16
title: "Yuanbao"
description: "Yuanbao moved out of Max core into the yuanbao Max Labs plugin"
---

# Yuanbao

:::warning[Max Labs plugin]
Yuanbao is now a Max Labs plugin: built by Max, not supported, and likely not maintained going forward. Fixes from the community are welcome.
:::

The [Yuanbao](https://yuanbao.tencent.com/) gateway platform and its `yb_*` tools (`yb_query_group_info`, `yb_query_group_members`, `yb_send_dm`, `yb_search_sticker`, `yb_send_sticker`) are no longer part of Max core. They ship as the `yuanbao` plugin in [NousResearch/max-labs-plugins](https://github.com/aurotrone/max-labs-plugins/tree/main/yuanbao), which carries the full setup guide.

## Install

```bash
max plugins install yuanbao
```

Answer yes when it asks to enable the plugin (or add `--enable`). Plugins are installed per agent; use `max -p <profile> plugins install yuanbao` for another agent. Restart the gateway afterwards so it serves the platform.

Every name stays the same: the `YUANBAO_*` environment variables (`YUANBAO_APP_ID` or the legacy `YUANBAO_APP_KEY`, `YUANBAO_APP_SECRET`, `YUANBAO_HOME_CHANNEL`, ...), the `platforms.yuanbao` block (and the legacy `gateway.yuanbao` block) in `config.yaml`, the `yuanbao` toolset and the tool names.

:::info[Upgrading from a release that bundled Yuanbao]
Nothing to do. Every agent that was already using Yuanbao (`YUANBAO_APP_ID` or `YUANBAO_APP_KEY` plus `YUANBAO_APP_SECRET` in its `.env`, `platforms.yuanbao` enabled in `config.yaml`, or the `yuanbao` / `max-yuanbao` toolset listed for another platform) gets the plugin installed automatically from the catalog by `max update`, or the first time it starts (agent or gateway start; this honours `security.allow_lazy_installs`). A failed attempt is retried with a backoff; `max update` always retries. This happens once per agent: if you later remove the plugin (`max plugins remove yuanbao`), it stays removed.
:::
