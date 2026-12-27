---
summary: "Run, update, and troubleshoot the Gateway included with the macOS app"
doc-schema-version: 1
read_when:
  - Running the Gateway included with Max.app
  - Debugging the macOS gateway launchd service
  - Installing the gateway CLI for macOS
title: "Gateway on macOS"
---

Max.app includes everything needed to run a Gateway on your Mac. You do
not need to install Node, Bun, or a global CLI.

On a fresh setup, the Gateway starts and stops with the app. You can also
[keep it running in the background](/platforms/mac/bundled-gateway#launchd-gateway-as-launchagent).
If a Gateway already runs on the configured port, the app connects to it instead.
The app never changes Gateways you manage yourself.

## First-run setup

<a id="automatic-setup" />

Leave **On this Mac** selected and choose **Next**. The app starts the Gateway
and continues to AI setup. If a step fails, choose **Try again**. If you close
setup early, reopen it from the app menu. Existing configurations keep their
connection. See [Onboarding (macOS app)](/start/onboarding) for the full flow.

### Terminal commands

The app creates `<state>/bin/max` to run its bundled CLI, where `<state>` is
`~/.max` or `~/.max-<profile>`. From a persistent location such as
`/Applications`, it also links `max-mac` there, and the first installation
adds that folder to your shell's `PATH`. Open a new terminal afterwards.

Later installations, other profiles, and files you created keep the existing
terminal default. To use another installation, run its full path, for example
`~/.max-<profile>/bin/max qr`. `--profile` and `MAX_PROFILE`
override the default.

### Existing and development Gateways

Remote connections and Gateways you manage yourself skip runtime installation.
If the app cannot read who owns the service, installation stops: check the
LaunchAgent and retry. For unbundled DEBUG builds, see
[macOS development setup](https://github.com/max/Max/blob/main/contributing/platforms/mac/dev-setup.md).

### Set up Chrome

In the dashboard, choose **Settings → This Mac → Set up Chrome on this device**,
then approve Chrome's permissions. This also works on remote-only Macs. See
[Chrome extension](/tools/chrome-extension).

## Manual recovery

- **Bundled setup failed:** choose **Retry setup**. If the bundled runtime is
  missing or incompatible, reinstall Max.app. A global CLI does not repair
  it.
- **The Gateway keeps crashing:** the app restarts it after 1, 2, 4, then 8
  seconds and stops after five fast failures. A healthy minute resets the count.
  Update or reinstall the app if failures persist, and include the Gateway log
  when reporting them.
- **"Max couldn’t repair your saved startup settings":** run
  `max gateway status --deep` with the
  [command for the affected profile](/platforms/mac/bundled-gateway#terminal-commands).
  If the command matches the service this app manages for that profile, run
  `max gateway install --force`, which can restart the Gateway, then reopen
  Max. If Max can't verify the saved command, don't force a reinstall;
  ask whoever set up that Gateway to restore the original settings.

### Install an independent Node Gateway

You can run a [Node Gateway](/install/node) instead of the bundled one and connect
the app to it. To hand over an existing app-managed Gateway, see
[Switch an app-managed Gateway to npm](/platforms/mac/switch-to-npm).

1. Find the app version in **About Max** or with `max-mac status --json`.
2. Use Node 26.15.1+ (recommended) or Node 24.24.0+.
3. Install the matching Max version (omit `--allow-scripts=max` on npm
   11.15 and earlier):

   ```bash
   npm install -g max@<version> --allow-scripts=max
   ```

## Launchd (Gateway as LaunchAgent)

To run the Gateway as a background service, turn on **Keep Max running when
the app is closed** in Dashboard device settings or during onboarding. It is off
by default and unavailable for Gateways you manage yourself. Quitting the app
then does **not** stop the Gateway. **Max Active** turns the LaunchAgent on
or off.

### Switch hosting modes

If the new mode fails to start, the app restores the previous one. If switching
to app hosting would lose service settings, the app leaves the service unchanged:
move the reported settings into the profile's configuration or `.env` file, run
`max gateway install --force`, then retry.

### Manage the service from the CLI

| Profile | Label                   | Plist                                                |
| ------- | ----------------------- | ---------------------------------------------------- |
| Default | `ai.max.gateway`   | `~/Library/LaunchAgents/ai.max.gateway.plist`   |
| Named   | `ai.max.<profile>` | `~/Library/LaunchAgents/ai.max.<profile>.plist` |

```bash
max gateway install
max gateway status --deep
max gateway restart
```

Select a named profile with `MAX_PROFILE`. Enabling an existing service from
the app keeps its saved runtime pin; if the pin is invalid, reinstall with
`--runtime` or `--runtime-path`. Disabling the service removes the pin. The app
leaves other processes on the port running, so resolve port conflicts yourself.

When a plugin runs `max` by name, it uses the build serving the Gateway, or
your own CLI if the service selects it. If an older service cannot find the CLI,
**update Max.app first** and reopen the affected profile. Then check the
launcher and reinstall (for a profile such as `work`, use
`~/.max-work/bin/max` and `--profile work`):

```bash
cli=~/.max/bin/max
if grep -Fq 'MAX_RELEASE_LAUNCHER_FORWARDED=1' "$cli"; then
  "$cli" --profile default gateway install --force
else
  echo "Launcher not refreshed. Check the profile and retry setup in Max.app."
fi
```

If the check fails, use **Retry setup** in the updated app.

To keep a local Gateway alongside a remote primary, see
[local hosting alongside a remote primary](/platforms/mac/remote#run-a-local-gateway-alongside-a-remote-primary).

### Runtime pins and migration state

App updates replace only app-managed runtimes under `<state>/runtime/`. If you
see **Gateway service uses an operator-pinned runtime; update it yourself**,
update that installation the way you installed it.

If status reports `migrationPending`, run `max doctor`. See
[local service runtime state](/reference/database-schemas/layout#local-daemon-service-intent).

### Unexpected repeated restarts

Run `max gateway status` and look for unexpected `ai.max.*` jobs,
especially ones with KeepAlive or commands that start, stop, or restart the
Gateway. JSON output lists them in `service.foreignLaunchdJobs`. To remove
confirmed stray jobs:

```bash
max doctor --fix
max gateway status
max health
```

Doctor removes only jobs it can verify as stray Gateway lifecycle commands, and
reports each removal. Do not use `launchctl submit` or a KeepAlive job to run
updates or Gateway lifecycle commands: they can create restart loops. See
[Doctor](/gateway/doctor).

### Attach-only development

When another process already owns the local Gateway, run the development app
without installing or changing its LaunchAgent:

```bash
scripts/restart-mac.sh --attach-only
```

Launching the app with `--attach-only` or `--no-launchd` does the same. The
setting persists in `~/.max/disable-launchagent`; remove that file to undo
it. Named profiles can attach only to their own profile's Gateway.

### Logs and installation identity

Gateway output, including early startup failures, is in
`~/Library/Logs/max/gateway.log` (profiles use `gateway-<profile>.log`). For
repeated `EADDRINUSE` errors, check for duplicate `ai.max.gateway` /
`ai.max.node` LaunchAgents; see
[Gateway troubleshooting](/gateway/troubleshooting#macos-launchd-supervisor-loop-with-duplicate-gateway%2Fnode-launchagents).

The shell CLI and running Gateway can belong to different installations even when
their versions match. Check with `max gateway status --deep`.

## App-hosted lifecycle and updates

Update Max.app to update its bundled Gateway. Do not use npm.

<a id="startup-and-crash-recovery" />

### What an app update does

The app prepares the new runtime, migrates databases, restarts the Gateway, and
checks its health before removing old builds. If the new Gateway cannot start,
the previous build and its pre-migration databases are restored and the app
reports the failure. If Doctor cleanup cannot be confirmed, the Gateway stays
stopped; keep the reported diagnostics before retrying. A paused Gateway stays
paused, and a Gateway already on a newer release is not downgraded.

### Legacy and remote installations

Existing app-managed Node services update through their installed CLI and keep
their runtime pin. With a remote primary, a legacy Mac node service and the local
companion Gateway update separately; both must be healthy before the update
completes.

### Replace a release app with a local build

Package the rebuild with the release identity. A default debug package has
separate permissions, preferences, and saved Gateways. See
[Replace an installed release app](https://github.com/max/Max/blob/main/contributing/platforms/mac/dev-setup.md#replace-an-installed-release-app).

### Existing app-managed Node services

<a id="checks-before-replacing-a-service" />
<a id="installations-that-stay-on-their-current-runtime" />
<a id="resume-a-paused-legacy-installation" />

For the default profile, the app moves an older app-managed Node service to its
bundled runtime in two steps: it first updates Node to the app's version, then
switches to Bun on the next launch or **Retry**. If a step fails, the Node
service is kept or restored and the app shows the error with Retry. Old Node
tools and the npm package stay available. A paused installation does both steps
when you choose **Resume**.

These stay on their current runtime:

- channel-policy installations
- independently managed services
- services with operator runtime pins, including pins to the app's Node tools
- named profiles

## Version compatibility

- **Worker error:** the app's private worker must match the app's exact build.
  Rebuild or reinstall the app; updating a global CLI does not help.
- **Schema-version error after a Gateway update:** update and relaunch
  Max.app too. The Gateway's database is not corrupt.
- **Connection problems:** open **Connection… → Connection** from the menu bar. It
  shows the Gateway's version and offers **Recheck**, **Update Gateway…**, or
  **Repair Gateway…** when needed.

## State directory on macOS

Keep Max state on a local disk. Avoid iCloud Drive and other synced folders;
sync latency and file locks can affect sessions, credentials, and Gateway state.
Set `MAX_STATE_DIR` only to a local path. See
[environment variables](/help/environment#path-related-env-vars).

To use a separate PostgreSQL config with an app-hosted Gateway, set
`MAX_CONFIG_PATH` when launching the app, and put the Gateway's credentials
in that config or the app environment. The profile's state directory and `.env`
file stay the same; use a named profile for separate credentials. For background
hosting, select PostgreSQL in the profile's standard `max.json` instead.

## Debug app connectivity

```bash
max-mac status --json
max-mac primary show --json
max-mac gateway list --json
```

You can also run `/Applications/Max.app/Contents/MacOS/max-mac`
directly. See [remote control](/platforms/mac/remote#macos-app-setup) for other
commands.

From a source checkout, test the WebSocket handshake and discovery:

```bash
cd apps/macos
swift run max-mac connect --json
swift run max-mac discover --timeout 3000 --json
```

`connect` also accepts `--url`, `--token`, `--timeout`, and `--probe`; `discover`
accepts `--include-local`. Compare discovery with
`max gateway discover --json`.

## Smoke check

```bash
MAX_SKIP_CHANNELS=1 \
MAX_SKIP_CANVAS_HOST=1 \
max gateway --port 18999 --bind loopback
```

Then:

```bash
max gateway call health --port 18999 --timeout 3000
```

## Runtime and credential details

Runtime builds live under `<state>/runtime/<runtimeBuildId>/`; `runtime/current`
selects the terminal CLI. The app keeps the current and previous builds.

### Service permissions after an update

App-managed services run `<state>/runtime/service/bun`, so Messages Automation
permission survives updates. The first move to this path requires approval once.
Replacing an ad-hoc or source-built Bun can reset Full Disk Access even if System
Settings still shows it enabled; grant it again for that path.

### Local authentication

Local connections use `gateway.auth.token` or `gateway.auth.password`, then the
app's environment variables. For remote connections, environment values win. If
token authentication applies and no credentials exist, the app saves a token
before starting its Gateway. See [Gateway configuration](/gateway/config-gateway).

For a remote connection, the app reads `gateway.remote.password` or
`gateway.remote.token` [SecretRefs](/gateway/secrets/secretref-contract) on this
Mac. If it can’t read them, unlock your vault and choose **Reload** in Dashboard.
Leave the sign-in fields blank when editing other settings to keep the reference.

If the app can’t read a local token that comes from a file, a command, or the
secret store, put the token in an environment variable available to both the app
and the Gateway, such as `LOCAL_GATEWAY_TOKEN`. Set `gateway.auth.token` to
`"${LOCAL_GATEWAY_TOKEN}"`, then reopen the app.

### Credential recovery

Credential migrations keep existing private keys and explicit pins. A migration
conflict stops startup and shows recovery guidance. See
[local client credentials](/reference/database-schemas/versioning#local-client-credentials).

## Related

- [macOS app](/platforms/macos)
- [Gateway runbook](/gateway)
