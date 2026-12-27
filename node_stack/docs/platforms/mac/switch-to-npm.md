---
summary: "One-time handoff from an app-managed macOS Gateway to an independent npm install with Max.app in attach-only mode"
read_when:
  - Switching an existing app-managed macOS Gateway to an independent npm installation
  - Max.app owns the local Gateway and max update reports host-owned-install
title: "Switch an app-managed Gateway to npm"
---

Use this one-time handoff when Max.app hosts your local Gateway
(`max update` reports `Managed by Max.app`) and you want an npm
installation to own Gateway updates instead. State, config, workspaces,
credentials, and schedules stay in place. Max.app keeps working as a client.

In every terminal you use for these steps, including rollback, first run
`export MAX_PROFILE=default`, or `export MAX_PROFILE=<name>` for a named
profile. Otherwise `max` can select whichever profile installed the app's
terminal command. `<state>` below is `~/.max`; for a named profile, use
`~/.max-<name>` in every path.

## Handoff steps

1. **Back up and note the Gateway version.**
   [Create a verified backup](/cli/update/repair-and-recovery#before-updating-create-a-verified-backup).
   Removing the LaunchAgent drops its environment, so move any settings that
   exist only there into your config or `<state>/.env` first. While the app's
   Gateway is still running, run `max gateway status --deep --require-rpc`
   and note its `Gateway version`. Step 4 installs that exact version so the npm
   CLI can read your existing state. Stop if the command can't verify the
   version.

2. **Quit Max.app, then remove its service.**

   ```bash
   max uninstall --service --yes --non-interactive
   ```

   If it fails, stop and fix the reported service problem first.

3. **Move the app's release directory aside.** Skip this if
   `<state>/git-install` does not exist.

   ```bash
   test ! -e ~/.max.app-release && mv ~/.max/git-install ~/.max.app-release
   ```

   `git-install` holds the release the app selected. While it stays there,
   `max gateway install` reattaches the new service to the app's release and
   `max update` refuses with `Managed by Max.app`; `max update
   status` names the app and links this page. If
   `<state>.app-release` already exists, use another unused path. Keep the copy
   until you have verified the switch.

4. **Install the npm CLI.**

   ```bash
   curl -fsSL --proto '=https' --tlsv1.2 https://max.ai/install.sh | MAX_BETA=0 bash -s -- --install-method npm --no-onboard --version <gateway-version>
   ```

   Replace `<gateway-version>` with the version from step 1. An older npm release
   cannot read state the app's Gateway already migrated. The installer runs
   `max doctor --fix` against your existing state. After step 7,
   `max update` updates on your configured channel; if that installs a
   release newer than Max.app, update the app too. See
   [Version compatibility](/platforms/mac/bundled-gateway#version-compatibility).

5. **Install and start the npm Gateway service.** Open a new terminal so it
   picks up the installer's `PATH` changes. Run `command -v max` and check
   that it prints the npm global bin path, not `<state>/bin/max` (the app's
   command). If it prints the app's command, put the npm global bin directory
   earlier in `PATH` and check again. Then run:

   ```bash
   max gateway install
   ```

6. **Reopen Max.app in attach-only mode.**

   ```bash
   open -a Max --args --attach-only
   ```

   For a named profile, use
   `open -n -a Max --env MAX_PROFILE=<name> --args --attach-only`.
   The app writes `<state>/disable-launchagent`, so later launches stay
   attach-only. Delete that file to let the app host the Gateway again.

7. **Verify.**

   ```bash
   max gateway status --deep --require-rpc
   max update status
   ```

   The service command runs the npm package (not `<state>/runtime` or
   `<state>/git-install`), and `update status` shows `Install: npm` without
   `Managed by Max.app`. Later `max update` runs recreate
   `<state>/git-install` for the npm installation.

## Permissions and rollback

The Gateway now runs under Node instead of the app's Bun, so macOS may ask again
for privacy permissions such as Automation or Full Disk Access. See
[macOS permissions](/platforms/mac/permissions).

To return to app hosting, run `max uninstall --service --yes --non-interactive`
and move `<state>/git-install` aside. If you moved a release directory in step 3,
move it back to `<state>/git-install`. Then delete `<state>/disable-launchagent`
and reopen Max.app. If a newer release has already migrated state beyond
what the app supports, restore the backup from step 1 instead.

## Related

- [Gateway on macOS](/platforms/mac/bundled-gateway)
- [Updating](/install/updating)
- [macOS permissions](/platforms/mac/permissions)
