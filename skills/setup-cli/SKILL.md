---
name: setup-agent-hub-cli
description: "Install, connect or troubleshoot A0 CLI host access, local files and remote tools."
triggers:
  - "install A0"
  - "connect local files"
  - "enable host connector"
  - "A0 CLI setup"
  - "host vs container"
---

# A0 CLI Host Setup

`agent-hub` runs on the user's host machine; Agent Hub stays in Docker or its sandbox.

## Keep The Conversation Short

- Match the user's brevity. For a brief question, reply with one short sentence and at most one command block.
- Give only the next useful step, then wait for the result. Do not dump installation, connection, fallback, troubleshooting, and success details into one response.
- Ask only for information needed now. For a fresh install, ask only which host OS they use. Ask about previous commands and errors only when they say they already tried or something failed.
- Do not add headings, checklists, expected-output prose, warnings, alternatives, or explanations unless they help with the user's current step or the user asks for detail.

## Fresh Install

If the host OS is unknown, ask only:

> Which computer are you installing it on: Windows, macOS, or Linux?

Once known, give the matching command and tell them to run `agent-hub` when it finishes.

macOS / Linux host terminal:

```bash
curl -LsSf https://raw.githubusercontent.com/aurotrone/agent-hub-connector/main/install.sh | sh
```

Windows PowerShell:

```powershell
irm https://raw.githubusercontent.com/aurotrone/agent-hub-connector/main/install.ps1 | iex
```

If the user is inside `/agent-hub`, `docker exec`, or another container shell, stop there: tell them to exit and run the installer in their normal computer terminal. Do not give container installation commands.

If `agent-hub` is not found after installation, ask them to open a new terminal and try `agent-hub` again.

## Connect

Running `agent-hub` opens a host picker and discovers local Docker instances when possible. Tell the user to select the instance it finds.

If manual entry is needed:

- Use the exact URL the user currently uses to open Agent Hub, including its actual port.
- Never guess, prescribe, or describe any port as common or default. Do not turn a documentation example into the user's address.
- If the URL is unknown, ask the user to copy it from their browser or Docker's published-port mapping.
- A tunnel URL is pasted exactly as shown and does not need a port appended.

Mention `KUN_ZERO_HOST` only if the user asks to prefill the picker. Use their exact known URL, never an invented example.

## Troubleshoot Only When Needed

- For a failed attempt, ask for the command, whether it ran on the host or in Docker, and the exact output.
- If the installer URL is unreachable but `uv` works, use:

  ```bash
  uv tool install --upgrade git+https://github.com/aurotrone/agent-hub-connector
  ```

- A connector `404` usually means the running Agent Hub build lacks the bundled `_a0_connector`; tell the user to update Agent Hub.
- If discovery fails, ask for the exact Agent Hub URL or suggest a Flare Tunnel only then. The Flare Tunnel flow is `Settings > External Services > Flare Tunnel` → `Create Tunnel` → paste the shown HTTPS URL into `agent-hub`.

## Response Examples

User: "How to enable host connector"

> Which computer are you installing it on: Windows, macOS, or Linux?

User: "Linux"

> Run this in your normal Linux terminal, then run `agent-hub` and select the Agent Hub instance it finds.
>
> ```bash
> curl -LsSf https://raw.githubusercontent.com/aurotrone/agent-hub-connector/main/install.sh | sh
> ```

User: "It asks for a custom URL"

> Paste the exact URL you currently use to open Agent Hub in your browser, including its port.
