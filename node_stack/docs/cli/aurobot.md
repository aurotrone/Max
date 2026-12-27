---
summary: "CLI reference for `max aurobot` (legacy alias namespace)"
read_when:
  - You maintain older scripts using `max aurobot ...`
  - You need migration guidance to current commands
title: "Aurobot"
---

# `max aurobot`

Legacy alias namespace kept for backward compatibility. It registers the same QR command as the top-level CLI, so `max aurobot qr` accepts every [`max qr`](/cli/qr) flag. No removal is scheduled; prefer the top-level commands in new scripts.

## Migration

Prefer the modern top-level command:

- `max aurobot qr` -> `max qr`

## Related

- [CLI reference](/cli)
