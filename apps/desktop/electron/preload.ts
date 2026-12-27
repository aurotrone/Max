import { contextBridge, ipcRenderer, webFrame, webUtils } from 'electron'

import { unwrapCloudSignInIpc } from '../../shared/src/cloud-signin-ipc'

import type { DesktopDefaultProfileChange, DesktopProfileRoute } from './desktop-profile'
import type { GatewayServiceBridge, GatewayServiceStatus } from './gateway-service-types'
import type { HudModifierApi, HudModifierStatus } from './hud-modifier-types'
import { customWindowControlsEnabled } from './window-controls'

// Which translucency the OS can back. Asked synchronously because the renderer
// needs it before its first paint, and answered by main because deciding it
// needs `os.release()` — a sandboxed preload may only require electron, events,
// timers and url, so importing node:os here throws before contextBridge runs
// and takes the ENTIRE bridge down with it (window.maxDesktop undefined =>
// "Desktop IPC bridge is unavailable"). No reply means no glass, which degrades
// to an ordinary opaque window rather than a page thinned over nothing.
const translucencySupport = ipcRenderer.sendSync('max:translucency:support')
const hudWindowing = ipcRenderer.sendSync('max:hud:windowing')
const hudNativeDrag = hudWindowing?.nativeDrag === true

const launchFlags: { localModels?: boolean; assumeFreshInstall?: boolean; launchId?: string } | undefined =
  ipcRenderer.sendSync('max:feature-flags')

// Local, sanitized skin payload for the first renderer theme paint. This does
// not wait on `gateway.ready`, so an unreachable remote primary cannot force
// the built-in palette over the skin configured on this machine.
const localSkin = ipcRenderer.sendSync('max:skin:local')

// This machine's UI preferences store (#145213), read before the first paint so
// a preference set in another window or in this machine's Webapp paints at once.
const uiPreferencesSnapshot = ipcRenderer.sendSync('max:ui-preferences:snapshot')

// Remember notifications even while the renderer is still booting with an old descriptor.
const endedLogins = new Set<string>()
const logoutListeners = new Set<(id: string) => void>()
ipcRenderer.on('max:remote-logout', (_event, id) => {
  endedLogins.add(id)
  logoutListeners.forEach(listener => listener(id))
})

contextBridge.exposeInMainWorld('maxDesktop', {
  onRemoteLogout: callback => {
    endedLogins.forEach(id => callback(id))
    logoutListeners.add(callback)

    return () => logoutListeners.delete(callback)
  },
  glassSupported: translucencySupport?.glass === true,
  translucencySupported: translucencySupport?.translucency === true,
  // Launch-flag fact: the app was started with --local, so the renderer may
  // show the local-models surfaces. Static for the window's lifetime.
  localModelsEnabled: launchFlags?.localModels === true,
  // Dev-only launch fact: an unpackaged app started with --fresh-install, so
  // onboarding treats this launch as a fresh install. Always false when packaged.
  assumeFreshInstall: launchFlags?.assumeFreshInstall === true,
  // This app launch's id: the same in every window until the app quits.
  launchId: typeof launchFlags?.launchId === 'string' ? launchFlags.launchId : undefined,
  localSkin: localSkin && typeof localSkin === 'object' ? localSkin : null,
  uiPreferences: {
    snapshot: uiPreferencesSnapshot && typeof uiPreferencesSnapshot === 'object' ? uiPreferencesSnapshot : null,
    read: () => ipcRenderer.invoke('max:ui-preferences:read'),
    write: payload => ipcRenderer.invoke('max:ui-preferences:write', payload),
    onChanged: callback => {
      const listener = (_event, snapshot) => callback(snapshot)
      ipcRenderer.on('max:ui-preferences:changed', listener)

      return () => ipcRenderer.removeListener('max:ui-preferences:changed', listener)
    }
  },
  getConnection: (profile, opts) => ipcRenderer.invoke('max:connection', profile, opts).then(unwrapCloudSignInIpc),
  // Loopback origin that hosts YouTube's player for the file:// renderer.
  getEmbedHostOrigin: () => ipcRenderer.invoke('max:embed-host:origin'),
  // Registry-scoped backend resolution: { connectionId, profile } → descriptor.
  getConnectionFor: payload => ipcRenderer.invoke('max:connection:for', payload).then(unwrapCloudSignInIpc),
  getProfileRoutes: (profiles, connectionId) =>
    ipcRenderer.invoke('max:plugin-profile-routes', profiles, connectionId),
  relayOwnerId: () => ipcRenderer.invoke('max:relay-owner-id'),
  revalidateConnection: (opts?: { connectionId?: null | string; force?: boolean; primary?: boolean }) =>
    ipcRenderer.invoke('max:connection:revalidate', opts),
  getGatewayWsUrl: (profile, options) =>
    ipcRenderer
      .invoke('max:gateway:ws-url', profile, options?.wake ? { wake: true } : undefined)
      .then(unwrapCloudSignInIpc),
  // Registry-scoped fresh WS URL: { connectionId, profile } → result shape of
  // getGatewayWsUrl, minted against that connection's backend.
  getGatewayWsUrlFor: payload => ipcRenderer.invoke('max:gateway:ws-url-for', payload).then(unwrapCloudSignInIpc),
  // { connectionId, profile, pluginId, path } → one-use local plugin socket URL, null, or { refused: 'permission' }.
  getPluginWsUrl: payload => ipcRenderer.invoke('max:plugin:ws-url', payload),
  // Union agent roster across every registered connection.
  getAgentRoster: () => ipcRenderer.invoke('max:agents:roster'),
  // Main → renderer: a source the last enumeration deferred can now be enumerated (a cold-start
  // Max Cloud listing resolved and named the machine awake), so a mounted roster re-pulls now
  // instead of waiting for a window focus. Carries no payload: nothing in the registry changed.
  onAgentRosterChanged: callback => {
    const listener = () => callback()
    ipcRenderer.on('max:agents:roster-changed', listener)

    return () => ipcRenderer.removeListener('max:agents:roster-changed', listener)
  },
  openSessionWindow: (sessionId, opts) => ipcRenderer.invoke('max:window:openSession', sessionId, opts),
  openSessionInTerminal: (sessionId, opts) => ipcRenderer.invoke('max:window:openInTerminal', sessionId, opts),
  openWindow: (options?: DesktopProfileRoute) => ipcRenderer.invoke('max:window:openInstance', options),
  openBrowserWindow: tabId => ipcRenderer.invoke('max:window:openBrowser', tabId),
  windowRelay: {
    send: payload => ipcRenderer.send('max:window:relay', payload),
    onMessage: callback => {
      const listener = (_event, payload) => callback(payload)
      ipcRenderer.on('max:window:relay', listener)

      return () => ipcRenderer.removeListener('max:window:relay', listener)
    }
  },
  onBrowserPopoutClosed: callback => {
    const listener = (_event, tabId) => callback(tabId)
    ipcRenderer.on('max:browser-popout:closed', listener)

    return () => ipcRenderer.removeListener('max:browser-popout:closed', listener)
  },
  claimAmbientCue: key => ipcRenderer.invoke('max:ambient:claim', key),
  windowControls: {
    custom: customWindowControlsEnabled(),
    minimize: () => ipcRenderer.send('max:window-control', 'minimize'),
    toggleMaximize: () => ipcRenderer.send('max:window-control', 'toggle-maximize'),
    close: () => ipcRenderer.send('max:window-control', 'close')
  },
  wakeIndicator: {
    getState: () => ipcRenderer.invoke('max:wake-indicator:get'),
    setState: state => ipcRenderer.send('max:wake-indicator:set', state),
    onState: callback => {
      const listener = (_event, state) => callback(state)
      ipcRenderer.on('max:wake-indicator:state', listener)

      return () => ipcRenderer.removeListener('max:wake-indicator:state', listener)
    }
  },
  chatOnboarding: {
    size: mode => ipcRenderer.send('max:window:size', mode)
  },
  petOverlay: {
    // Main renderer → main process: window lifecycle + drag. `request` is
    // `{ bounds, screen }`; resolves with the screen bounds it actually used.
    open: request => ipcRenderer.invoke('max:pet-overlay:open', request),
    close: () => ipcRenderer.invoke('max:pet-overlay:close'),
    setBounds: bounds => ipcRenderer.send('max:pet-overlay:set-bounds', bounds),
    setIgnoreMouse: ignore => ipcRenderer.send('max:pet-overlay:ignore-mouse', ignore),
    // Flip the overlay focusable (and focus it) while the composer needs keys.
    setFocusable: focusable => ipcRenderer.send('max:pet-overlay:set-focusable', focusable),
    // Main renderer → overlay (forwarded by main): push the latest pet state.
    pushState: payload => ipcRenderer.send('max:pet-overlay:state', payload),
    // Overlay → main renderer (forwarded by main): pop back in / composer submit.
    control: payload => ipcRenderer.send('max:pet-overlay:control', payload),
    // Overlay subscribes to state pushes.
    onState: callback => {
      const listener = (_event, payload) => callback(payload)
      ipcRenderer.on('max:pet-overlay:state', listener)

      return () => ipcRenderer.removeListener('max:pet-overlay:state', listener)
    },
    // Main renderer subscribes to overlay control messages.
    onControl: callback => {
      const listener = (_event, payload) => callback(payload)
      ipcRenderer.on('max:pet-overlay:control', listener)

      return () => ipcRenderer.removeListener('max:pet-overlay:control', listener)
    }
  },
  // HUD mode: the chrome-free floating chat. A full app renderer (own gateway)
  // sized as a floating bar, so it mounts the real composer. Main owns the
  // window; `onChanged` keeps every window's toggle truthful.
  hud: {
    nativeDrag: hudNativeDrag,
    windowing: {
      clientPlacement: hudWindowing?.clientPlacement !== false,
      controlDrag: hudWindowing?.controlDrag === true,
      nativeDrag: hudNativeDrag,
      solid: hudWindowing?.solid === true,
      workspaceTransfer: hudWindowing?.workspaceTransfer === true
    },
    open: request => ipcRenderer.invoke('max:hud:open', request),
    close: () => ipcRenderer.invoke('max:hud:close'),
    setIgnoreMouse: ignore => ipcRenderer.send('max:hud:ignore-mouse', ignore),
    beginMove: () => ipcRenderer.send('max:hud:begin-move'),
    endMove: () => ipcRenderer.send('max:hud:end-move'),
    moveBy: delta => ipcRenderer.send('max:hud:move-by', delta),
    setWorkspaceTransfer: transferring => ipcRenderer.send('max:hud:workspace-transfer', transferring),
    setBounds: bounds => ipcRenderer.send('max:hud:set-bounds', bounds),
    resetLayout: () => ipcRenderer.invoke('max:hud:reset-layout'),
    // Whether the band covers the window below the bar. Main pairs it with the
    // user's translucency setting to decide the native frost (macOS vibrancy /
    // Windows 11 DWM backdrop) — see hudFrostFor.
    setFrost: showing => ipcRenderer.invoke('max:hud:frost', showing),
    // The HUD tells main which session it is on; main hands that back to the
    // app window when the HUD closes, so the app can re-home onto it.
    setSession: sessionId => ipcRenderer.send('max:hud:session', sessionId),
    onGoto: callback => {
      const listener = (_event, sessionId) => callback(sessionId)
      ipcRenderer.on('max:hud:goto', listener)

      return () => ipcRenderer.removeListener('max:hud:goto', listener)
    },
    onChanged: callback => {
      const listener = (_event, state) => callback(state)
      ipcRenderer.on('max:hud:changed', listener)

      return () => ipcRenderer.removeListener('max:hud:changed', listener)
    },
    // Linux only, and silent elsewhere: where the cursor is, in page
    // coordinates, or null when it has left the window. Stands in for the
    // mousemove that `setIgnoreMouseEvents(true, { forward: true })` delivers on
    // macOS and Windows but not here.
    onCursor: callback => {
      const listener = (_event, point) => callback(point)
      ipcRenderer.on('max:hud:cursor', listener)

      return () => ipcRenderer.removeListener('max:hud:cursor', listener)
    },
    // Main's game-overlay watch: whether a fullscreen app (a game) is under
    // the HUD, so the renderer can step back to the low-opacity overlay
    // treatment while one owns the screen.
    onGameOverlay: callback => {
      const listener = (_event, state) => callback(state)
      ipcRenderer.on('max:hud:game-overlay', listener)

      return () => ipcRenderer.removeListener('max:hud:game-overlay', listener)
    }
  },
  hudModifier: {
    getSettings: () => ipcRenderer.invoke('max:hud-modifier:settings:get'),
    setEnabled: enabled => ipcRenderer.invoke('max:hud-modifier:settings:set', enabled),
    openPermissionSettings: () => ipcRenderer.invoke('max:hud-modifier:permission'),
    onStatus: callback => {
      const listener = (_event: Electron.IpcRendererEvent, status: HudModifierStatus) => callback(status)
      ipcRenderer.on('max:hud-modifier:status', listener)

      return () => ipcRenderer.removeListener('max:hud-modifier:status', listener)
    }
  } satisfies HudModifierApi,
  // macOS native screenshot gesture; captures require a main-issued request.
  screenshot:
    process.platform === 'darwin'
      ? {
          getSettings: () => ipcRenderer.invoke('max:screenshot:settings:get'),
          setEnabled: enabled => ipcRenderer.invoke('max:screenshot:settings:set', enabled),
          openPermissionSettings: kind => ipcRenderer.invoke('max:screenshot:permission', kind),
          capture: requestId => ipcRenderer.invoke('max:screenshot:capture', requestId),
          onStatus: callback => {
            const listener = (_event, status) => callback(status)
            ipcRenderer.on('max:screenshot:status', listener)

            return () => ipcRenderer.removeListener('max:screenshot:status', listener)
          },
          onRequest: callback => {
            const channel = 'max:screenshot:request'
            const listener = (_event, requestId) => callback(requestId)

            if (ipcRenderer.listenerCount(channel) === 0) {
              ipcRenderer.send('max:screenshot:subscribe', true)
            }

            ipcRenderer.on(channel, listener)

            return () => {
              ipcRenderer.removeListener(channel, listener)

              if (ipcRenderer.listenerCount(channel) === 0) {
                ipcRenderer.send('max:screenshot:subscribe', false)
              }
            }
          }
        }
      : undefined,
  // Quick Entry: the global-hotkey mini composer window. Main owns the OS
  // shortcut + the persisted preference; the quick window only captures text
  // and hands it back, and the primary renderer submits it through the normal
  // prompt path.
  quickEntry: {
    getSettings: () => ipcRenderer.invoke('max:quick-entry:settings:get'),
    setSettings: patch => ipcRenderer.invoke('max:quick-entry:settings:set', patch),
    // Invoke returns the delivery result so the draft is not lost (#85590).
    submit: payload => ipcRenderer.invoke('max:quick-entry:submit', payload),
    // Main cannot invoke the primary renderer, so it receives this ack (#85590).
    ackSubmit: (correlationId, result) => ipcRenderer.send('max:quick-entry:ack', { correlationId, result }),
    dismiss: () => ipcRenderer.send('max:quick-entry:dismiss'),
    // Quick window only: other apps' windows by name, capture of the one picked,
    // and dropping a captured image the user removed before sending.
    listWindows: () => ipcRenderer.invoke('max:quick-entry:windows'),
    captureWindow: choiceId => ipcRenderer.invoke('max:quick-entry:capture-window', choiceId),
    releaseWindow: attachmentId => ipcRenderer.invoke('max:quick-entry:release-window', attachmentId),
    // Primary renderer → main → quick window: gateway connection state + the
    // recent-session options the target picker offers. Main caches the latest
    // payload so a freshly spawned quick window starts from truth.
    pushState: payload => ipcRenderer.send('max:quick-entry:state', payload),
    // Quick window subscribes to those pushes.
    onState: callback => {
      const listener = (_event, payload) => callback(payload)
      ipcRenderer.on('max:quick-entry:state', listener)

      return () => ipcRenderer.removeListener('max:quick-entry:state', listener)
    },
    // Main → primary renderer: a submit captured by the quick window.
    onSubmit: callback => {
      const listener = (_event, payload) => callback(payload)
      ipcRenderer.on('max:quick-entry:submit', listener)

      return () => ipcRenderer.removeListener('max:quick-entry:submit', listener)
    },
    // Main → quick window: you were just summoned (reset draft + refocus).
    onShown: callback => {
      const listener = () => callback()
      ipcRenderer.on('max:quick-entry:shown', listener)

      return () => ipcRenderer.removeListener('max:quick-entry:shown', listener)
    },
    // Main → quick window: the outcome of a submit whose relay already timed
    // out. Delivery is now KNOWN — reconcile the unknown state instead of
    // leaving the user to resend a prompt that may already be delivered.
    onLateResult: callback => {
      const listener = (_event, payload) => callback(payload)
      ipcRenderer.on('max:quick-entry:late-result', listener)

      return () => ipcRenderer.removeListener('max:quick-entry:late-result', listener)
    }
  },
  getBootProgress: () => ipcRenderer.invoke('max:boot-progress:get'),
  getConnectionConfig: profile => ipcRenderer.invoke('max:connection-config:get', profile),
  transferSource: profile => ipcRenderer.invoke('max:transfer-source', profile),
  saveConnectionConfig: payload => ipcRenderer.invoke('max:connection-config:save', payload),
  applyConnectionConfig: payload => ipcRenderer.invoke('max:connection-config:apply', payload),
  testConnectionConfig: payload => ipcRenderer.invoke('max:connection-config:test', payload),
  // Plugin SDK host.setProfileBackend / clearProfileBackend: main confirms
  // natively before a plugin's backend serves, or stops serving, a profile.
  setProfileBackend: payload => ipcRenderer.invoke('max:profile-backend:set', payload),
  confirmSetProfileBackend: payload => ipcRenderer.invoke('max:profile-backend:confirm-set', payload),
  clearProfileBackend: payload => ipcRenderer.invoke('max:profile-backend:clear', payload),
  confirmClearProfileBackend: payload => ipcRenderer.invoke('max:profile-backend:confirm-clear', payload),
  // Opt-in OS-keychain encryption for stored gateway secrets (default off —
  // see secret-storage-policy.ts). get never touches the OS keychain.
  getSecretStorageEncryption: () => ipcRenderer.invoke('max:secret-storage:get'),
  setSecretStorageEncryption: (on: boolean) => ipcRenderer.invoke('max:secret-storage:set', on),
  // v2 multi-connection registry: named agent sources (local / remote / cloud / ssh).
  connections: {
    list: () => ipcRenderer.invoke('max:connections:list'),
    save: payload => ipcRenderer.invoke('max:connections:save', payload),
    remove: id => ipcRenderer.invoke('max:connections:remove', id),
    setPrimary: id => ipcRenderer.invoke('max:connections:set-primary', id),
    setLaunchMode: mode => ipcRenderer.invoke('max:connections:set-launch-mode', mode),
    setLastUsed: id => ipcRenderer.invoke('max:connections:set-last-used', id),
    test: id => ipcRenderer.invoke('max:connections:test', id),
    updateManaged: id => ipcRenderer.invoke('max:connections:update-managed', id),
    // Fan out `max update` to every eligible registered connection.
    // Optional excludeIds skips rows the caller updates through another path.
    updateAll: options => ipcRenderer.invoke('max:connections:update-all', options),
    // Registry lifecycle push (main → renderer): a connection was removed or
    // materially edited, so secondaries scoped to it must be disposed (and,
    // for edits, re-dialed at the new target).
    onChanged: callback => {
      const listener = (_event, payload) => callback(payload)
      ipcRenderer.on('max:connections:changed', listener)

      return () => ipcRenderer.removeListener('max:connections:changed', listener)
    }
  },
  sshConfigHosts: () => ipcRenderer.invoke('max:ssh-config:hosts'),
  sshResolveHost: host => ipcRenderer.invoke('max:ssh-config:resolve', host),
  probeConnectionConfig: remoteUrl => ipcRenderer.invoke('max:connection-config:probe', remoteUrl),
  // `options` lets a registry-editor draft sign in BEFORE it is saved: the
  // main process settles the draft's connection id up front so the login
  // window writes into the per-connection cookie jar the saved entry will
  // read (not the legacy shared jar an unsaved URL would fall back to).
  oauthLoginConnectionConfig: (remoteUrl, options) =>
    ipcRenderer.invoke('max:connection-config:oauth-login', remoteUrl, options),
  oauthLogoutConnectionConfig: remoteUrl => ipcRenderer.invoke('max:connection-config:oauth-logout', remoteUrl),
  // Max Cloud: one system-browser sign-in powers discovery + silent
  // per-agent sign-in (portal token exchange).
  cloud: {
    status: () => ipcRenderer.invoke('max:cloud:status'),
    login: () => ipcRenderer.invoke('max:cloud:login'),
    cancelLogin: () => ipcRenderer.invoke('max:cloud:login-cancel'),
    loginUrl: () => ipcRenderer.invoke('max:cloud:login-url'),
    logout: () => ipcRenderer.invoke('max:cloud:logout'),
    discover: () => ipcRenderer.invoke('max:cloud:discover'),
    agentSignIn: (dashboardUrl, agentId) => ipcRenderer.invoke('max:cloud:agent-sign-in', dashboardUrl, agentId)
  },
  profile: {
    getDefault: () => ipcRenderer.invoke('max:profile:default:get'),
    setDefault: (route: DesktopProfileRoute) => ipcRenderer.invoke('max:profile:default:set', route),
    onDefaultChanged: (callback: (route: DesktopProfileRoute | null, change?: DesktopDefaultProfileChange) => void) => {
      const listener = (
        _event: Electron.IpcRendererEvent,
        route: DesktopProfileRoute | null,
        change?: DesktopDefaultProfileChange
      ) => callback(route, change)
      ipcRenderer.on('max:profile:default:changed', listener)

      return () => ipcRenderer.removeListener('max:profile:default:changed', listener)
    },
    get: () => ipcRenderer.invoke('max:profile:get'),
    remember: name => ipcRenderer.invoke('max:profile:remember', name),
    importConnections: (record: Record<string, string>) =>
      ipcRenderer.invoke('max:profile:connections:import', record),
    rememberConnection: (connectionId: string, profile: string) =>
      ipcRenderer.invoke('max:profile:connections:remember', connectionId, profile),
    set: name => ipcRenderer.invoke('max:profile:set', name)
  },
  // Main answers with its envelope (apps/shared/src/cloud-signin-ipc.ts): the
  // remote body, a refused Cloud sign-in, or an expected 404 (which Electron
  // would otherwise log with a stack), each its own variant, never by shape.
  api: request => ipcRenderer.invoke('max:api', request).then(unwrapCloudSignInIpc),
  notify: payload => ipcRenderer.invoke('max:notify', payload),
  notifySupported: () => ipcRenderer.invoke('max:notify:supported'),
  claimStartupLatency: () => ipcRenderer.invoke('max:startup-latency:claim'),
  requestMicrophoneAccess: () => ipcRenderer.invoke('max:requestMicrophoneAccess'),
  readWindowBelow: () => ipcRenderer.invoke('max:window:readBelow'),
  readFileDataUrl: (filePath, mode) => ipcRenderer.invoke('max:readFileDataUrl', filePath, mode),
  readFileDataUrlForAttach: filePath => ipcRenderer.invoke('max:readFileDataUrlForAttach', filePath),
  dataUrlReadMax: {
    get: () => ipcRenderer.invoke('max:data-url-read-max:get'),
    set: maxMb => ipcRenderer.invoke('max:data-url-read-max:set', maxMb)
  },
  readFileText: (filePath, options) => ipcRenderer.invoke('max:readFileText', filePath, options),
  readPluginSource: (filePath: string) => ipcRenderer.invoke('max:readPluginSource', filePath),
  selectPaths: options => ipcRenderer.invoke('max:selectPaths', options),
  selectSavePath: options => ipcRenderer.invoke('max:selectSavePath', options),
  saveTextFileAs: request => ipcRenderer.invoke('max:saveTextFileAs', request),
  writeClipboard: text => ipcRenderer.invoke('max:writeClipboard', text),
  readClipboard: () => ipcRenderer.invoke('max:readClipboard'),
  saveGatewayFile: payload => ipcRenderer.invoke('max:saveGatewayFile', payload),
  saveImageFromUrl: url => ipcRenderer.invoke('max:saveImageFromUrl', url),
  contextMenuEdit: command => ipcRenderer.invoke('max:context-menu:edit', command),
  contextMenuCopyImage: () => ipcRenderer.invoke('max:context-menu:copy-image'),
  contextMenuSpellcheck: action => ipcRenderer.invoke('max:context-menu:spellcheck', action),
  contextMenuGuestAddWord: payload => ipcRenderer.invoke('max:context-menu:guest-add-word', payload),
  spellcheckDictionary: (op, word) => ipcRenderer.invoke('max:spellcheck:dictionary', { op, word }),
  onContextMenuSpellcheck: callback => {
    const listener = (_event, payload) => callback(payload)
    ipcRenderer.on('max:context-menu-spellcheck', listener)

    return () => ipcRenderer.removeListener('max:context-menu-spellcheck', listener)
  },
  saveImageBuffer: (data, ext, name) => ipcRenderer.invoke('max:saveImageBuffer', { data, ext, name }),
  capturePreview: payload => ipcRenderer.invoke('max:capturePreview', payload),
  savePastedText: text => ipcRenderer.invoke('max:savePastedText', { text }),
  saveClipboardImage: () => ipcRenderer.invoke('max:saveClipboardImage'),
  getPathForFile: file => {
    try {
      return webUtils.getPathForFile(file) || ''
    } catch {
      return ''
    }
  },
  normalizePreviewTarget: (target, baseDir, mode) =>
    ipcRenderer.invoke('max:normalizePreviewTarget', target, baseDir, mode),
  watchPreviewFile: url => ipcRenderer.invoke('max:watchPreviewFile', url),
  watchDirectory: dir => ipcRenderer.invoke('max:watchDirectory', dir),
  stopPreviewFileWatch: id => ipcRenderer.invoke('max:stopPreviewFileWatch', id),
  setActiveWork: payload => ipcRenderer.send('max:active-work', payload),
  scheduleStreamWorkWake: (token, delayMs) => ipcRenderer.send('max:stream-work-wake', { token, delayMs }),
  onStreamWorkWake: callback => {
    const listener = (_event, token) => callback(token)
    ipcRenderer.on('max:stream-work-ready', listener)

    return () => ipcRenderer.removeListener('max:stream-work-ready', listener)
  },
  setTitleBarTheme: payload => ipcRenderer.send('max:titlebar-theme', payload),
  setNativeTheme: mode => ipcRenderer.send('max:native-theme', mode),
  setTranslucency: payload => ipcRenderer.send('max:translucency', payload),
  setKeepAwake: mode => ipcRenderer.send('max:keep-awake', mode),
  // Once per computer, after a timed sleep interrupted a turn with keep-awake off.
  onKeepAwakeOffer: callback => {
    const listener = () => callback()
    ipcRenderer.on('max:keep-awake-offer', listener)

    return () => ipcRenderer.removeListener('max:keep-awake-offer', listener)
  },
  minimizeToTray: {
    get: () => ipcRenderer.invoke('max:minimize-to-tray:get'),
    set: on => ipcRenderer.invoke('max:minimize-to-tray:set', on),
    onChanged: callback => {
      const listener = (_event, status) => callback(status)
      ipcRenderer.on('max:minimize-to-tray:changed', listener)

      return () => ipcRenderer.removeListener('max:minimize-to-tray:changed', listener)
    }
  },
  gatewayService: {
    get: () => ipcRenderer.invoke('max:gateway-service:get'),
    set: enabled => ipcRenderer.invoke('max:gateway-service:set', enabled),
    onChanged: callback => {
      const listener = (_event: unknown, status: GatewayServiceStatus) => callback(status)
      ipcRenderer.on('max:gateway-service:changed', listener)

      return () => ipcRenderer.removeListener('max:gateway-service:changed', listener)
    }
  } satisfies GatewayServiceBridge,
  setDisableF12: blocked => ipcRenderer.send('max:devtools:disable-f12', blocked),
  setF12ShortcutActive: active => ipcRenderer.send('max:f12ShortcutActive', Boolean(active)),
  onF12Shortcut: callback => {
    const listener = (_event, input) => callback(input)
    ipcRenderer.on('max:f12-shortcut', listener)

    return () => ipcRenderer.removeListener('max:f12-shortcut', listener)
  },
  setArchiveUndoShortcutActive: active => ipcRenderer.send('max:archiveUndoShortcutActive', Boolean(active)),
  onUndoShortcut: callback => {
    const listener = (_event: Electron.IpcRendererEvent, source?: 'menu') => callback(source)
    ipcRenderer.on('max:undo-shortcut', listener)

    return () => ipcRenderer.removeListener('max:undo-shortcut', listener)
  },
  setPreviewShortcutActive: active => ipcRenderer.send('max:previewShortcutActive', Boolean(active)),
  setPreviewGuestHidden: (webContentsId, hidden) =>
    ipcRenderer.send('max:preview-guest-hidden', { webContentsId, hidden: Boolean(hidden) }),
  beginPreviewGuestActivity: webContentsId => ipcRenderer.invoke('max:preview-guest-activity:begin', webContentsId),
  endPreviewGuestActivity: token => ipcRenderer.invoke('max:preview-guest-activity:end', token),
  executePreviewGuestScript: (token, code) => ipcRenderer.invoke('max:preview-guest-activity:script', token, code),
  syncPreviewSignins: request => ipcRenderer.invoke('max:preview-signins:sync', request),
  migratePreviewSigninsForProfile: (request: { oldProfile: string; newProfile: string }) =>
    ipcRenderer.invoke('max:preview-signins:profile-renamed', request),
  dropPreviewSigninsForProfile: (request: { profile: string }) =>
    ipcRenderer.invoke('max:preview-signins:profile-deleted', request),
  openExternal: url => ipcRenderer.invoke('max:openExternal', url),
  freeTierChallenge: {
    // Load the account service's challenge page in a hidden window (revealed
    // only if the page asks for the human). Resolves with how it ended.
    run: request => ipcRenderer.invoke('max:freeTierChallenge:run', request)
  },
  mcpOauth: {
    // One-shot loopback listener for MCP OAuth against remote backends: bind
    // on this machine, hand redirectUri to mcp.servers.oauth.start, then wait
    // for the provider redirect and relay code/state via oauth.callback.
    listen: () => ipcRenderer.invoke('max:mcp-oauth:listen'),
    wait: (id, timeoutMs) => ipcRenderer.invoke('max:mcp-oauth:wait', id, timeoutMs),
    cancel: id => ipcRenderer.invoke('max:mcp-oauth:cancel', id)
  },
  openPreviewInBrowser: url => ipcRenderer.invoke('max:openPreviewInBrowser', url),
  reachPreviewUrl: url => ipcRenderer.invoke('max:preview:reach', url),
  setActiveConnectionRoute: route => ipcRenderer.send('max:connection:active-route', route),
  fetchLinkTitle: url => ipcRenderer.invoke('max:fetchLinkTitle', url),
  resolveFavicon: url => ipcRenderer.invoke('max:resolveFavicon', url),
  sanitizeWorkspaceCwd: cwd => ipcRenderer.invoke('max:workspace:sanitize', cwd),
  settings: {
    getDefaultProjectDir: () => ipcRenderer.invoke('max:setting:defaultProjectDir:get'),
    setDefaultProjectDir: dir => ipcRenderer.invoke('max:setting:defaultProjectDir:set', dir),
    pickDefaultProjectDir: () => ipcRenderer.invoke('max:setting:defaultProjectDir:pick')
  },
  preparedSubmissions: {
    read: () => ipcRenderer.invoke('max:prepared-submissions:read'),
    update: (key, entry) => ipcRenderer.invoke('max:prepared-submissions:update', key, entry),
    compareAndSet: (key, expected, entry) =>
      ipcRenderer.invoke('max:prepared-submissions:compare-and-set', key, expected, entry)
  },
  zoom: {
    // Current zoom of this window, as { level, percent }.
    get: () => ipcRenderer.invoke('max:zoom:get'),
    // Synchronous zoom factor (1 = 100%). Coordinate math needs it in the
    // same tick as the event it converts, so no IPC round-trip here.
    factor: () => webFrame.getZoomFactor(),
    setPercent: percent => ipcRenderer.send('max:zoom:set-percent', percent),
    // Fires on every zoom change, including the Ctrl/Cmd +/-/0 shortcuts,
    // so the settings UI can stay in sync with the keyboard.
    onChanged: callback => {
      const listener = (_event, payload) => callback(payload)
      ipcRenderer.on('max:zoom:changed', listener)

      return () => ipcRenderer.removeListener('max:zoom:changed', listener)
    }
  },
  revealLogs: () => ipcRenderer.invoke('max:logs:reveal'),
  takeCrashRecoveryNotices: () => ipcRenderer.invoke('max:crash-notice:take'),
  getRecentLogs: () => ipcRenderer.invoke('max:logs:recent'),
  // Fire-and-forget: persists a renderer error-boundary catch (with component
  // stack) to desktop.log so crashes survive the window (#79428).
  reportRendererError: report => ipcRenderer.send('max:logs:renderer-error', report),
  logLine: (line: string): void => ipcRenderer.send('max:logs:renderer-line', line),
  readDir: dirPath => ipcRenderer.invoke('max:fs:readDir', dirPath),
  gitRoot: startPath => ipcRenderer.invoke('max:fs:gitRoot', startPath),
  revealPath: targetPath => ipcRenderer.invoke('max:fs:reveal', targetPath),
  openDir: dirPath => ipcRenderer.invoke('max:fs:openDir', dirPath),
  desktopPluginsRoot: () => ipcRenderer.invoke('max:fs:desktopPluginsRoot'),
  reconcileDesktopPlugins: async () => (await ipcRenderer.invoke('max:fs:reconcileDesktopPlugins')).published,
  reconcileDesktopPluginsReport: () => ipcRenderer.invoke('max:fs:reconcileDesktopPlugins'),
  adoptDesktopHalf: payload => ipcRenderer.invoke('max:fs:adoptDesktopHalf', payload),
  logsRoot: (profile?: string) => ipcRenderer.invoke('max:fs:logsRoot', profile),
  renamePath: (targetPath, newName) => ipcRenderer.invoke('max:fs:rename', targetPath, newName),
  writeTextFile: (filePath, content) => ipcRenderer.invoke('max:fs:writeText', filePath, content),
  trashPath: targetPath => ipcRenderer.invoke('max:fs:trash', targetPath),
  pluginFiles: {
    request: (pluginId, labels) => ipcRenderer.invoke('max:pluginFiles:request', pluginId, labels),
    grants: pluginId => ipcRenderer.invoke('max:pluginFiles:grants', pluginId),
    revoke: (pluginId, folderId) => ipcRenderer.invoke('max:pluginFiles:revoke', pluginId, folderId),
    op: (pluginId, request) => ipcRenderer.invoke('max:pluginFiles:op', pluginId, request),
    onChanged: callback => {
      const listener = (_event, change) => callback(change)
      ipcRenderer.on('max:pluginFiles:changed', listener)

      return () => ipcRenderer.removeListener('max:pluginFiles:changed', listener)
    }
  },
  git: {
    worktreeList: repoPath => ipcRenderer.invoke('max:git:worktreeList', repoPath),
    worktreeAdd: (repoPath, options) => ipcRenderer.invoke('max:git:worktreeAdd', repoPath, options),
    worktreeRemove: (repoPath, worktreePath, options) =>
      ipcRenderer.invoke('max:git:worktreeRemove', repoPath, worktreePath, options),
    branchSwitch: (repoPath, branch) => ipcRenderer.invoke('max:git:branchSwitch', repoPath, branch),
    branchList: repoPath => ipcRenderer.invoke('max:git:branchList', repoPath),
    baseBranchList: repoPath => ipcRenderer.invoke('max:git:baseBranchList', repoPath),
    repoStatus: repoPath => ipcRenderer.invoke('max:git:repoStatus', repoPath),
    fileDiff: (repoPath, filePath) => ipcRenderer.invoke('max:git:fileDiff', repoPath, filePath),
    scanRepos: (roots, options) => ipcRenderer.invoke('max:git:scanRepos', roots, options),
    review: {
      list: (repoPath, scope, baseRef) => ipcRenderer.invoke('max:git:review:list', repoPath, scope, baseRef),
      diff: (repoPath, filePath, scope, baseRef, staged) =>
        ipcRenderer.invoke('max:git:review:diff', repoPath, filePath, scope, baseRef, staged),
      stage: (repoPath, filePath) => ipcRenderer.invoke('max:git:review:stage', repoPath, filePath),
      unstage: (repoPath, filePath) => ipcRenderer.invoke('max:git:review:unstage', repoPath, filePath),
      revert: (repoPath, filePath) => ipcRenderer.invoke('max:git:review:revert', repoPath, filePath),
      revParse: (repoPath, ref) => ipcRenderer.invoke('max:git:review:revParse', repoPath, ref),
      commit: (repoPath, message, push) => ipcRenderer.invoke('max:git:review:commit', repoPath, message, push),
      commitContext: repoPath => ipcRenderer.invoke('max:git:review:commitContext', repoPath),
      push: repoPath => ipcRenderer.invoke('max:git:review:push', repoPath),
      shipInfo: repoPath => ipcRenderer.invoke('max:git:review:shipInfo', repoPath),
      prList: (repoPath, branches, numbers) =>
        ipcRenderer.invoke('max:git:review:prList', repoPath, branches, numbers),
      createPr: repoPath => ipcRenderer.invoke('max:git:review:createPr', repoPath)
    }
  },
  terminal: {
    attach: id => ipcRenderer.invoke('max:terminal:attach', id),
    cwd: id => ipcRenderer.invoke('max:terminal:cwd', id),
    dispose: id => ipcRenderer.invoke('max:terminal:dispose', id),
    resize: (id, size) => ipcRenderer.invoke('max:terminal:resize', id, size),
    start: options => ipcRenderer.invoke('max:terminal:start', options),
    write: (id, data) => ipcRenderer.invoke('max:terminal:write', id, data),
    onData: (id, callback) => {
      const channel = `max:terminal:${id}:data`
      const listener = (_event, payload) => callback(payload)
      ipcRenderer.on(channel, listener)

      return () => ipcRenderer.removeListener(channel, listener)
    },
    onExit: (id, callback) => {
      const channel = `max:terminal:${id}:exit`
      const listener = (_event, payload) => callback(payload)
      ipcRenderer.on(channel, listener)

      return () => ipcRenderer.removeListener(channel, listener)
    }
  },
  userDevice: {
    state: () => ipcRenderer.invoke('max:user-device:state'),
    setMode: (agent, mode) => ipcRenderer.invoke('max:user-device:set-mode', agent, mode),
    forgetAgent: (agent, renamedTo) => ipcRenderer.invoke('max:user-device:forget-agent', agent, renamedTo),
    authorize: (params, agent, consented) =>
      ipcRenderer.invoke('max:user-device:authorize', params, agent, consented === true),
    exec: (params, agent) => ipcRenderer.invoke('max:user-device:exec', params, agent),
    cancel: (params, agent) => ipcRenderer.invoke('max:user-device:cancel', params, agent),
    release: (params, agent) => ipcRenderer.invoke('max:user-device:release', params, agent),
    onChanged: callback => {
      const listener = (_event, payload) => callback(payload)
      ipcRenderer.on('max:user-device:changed', listener)

      return () => ipcRenderer.removeListener('max:user-device:changed', listener)
    }
  },
  onClosePreviewRequested: callback => {
    const listener = () => callback()
    ipcRenderer.on('max:close-preview-requested', listener)

    return () => ipcRenderer.removeListener('max:close-preview-requested', listener)
  },
  onPreviewNav: callback => {
    const listener = (_event, command, requestId?: unknown) => {
      const claimed = callback(command) === true

      if (typeof requestId === 'number') {
        ipcRenderer.send('max:preview-nav-result', requestId, claimed)
      }
    }

    ipcRenderer.on('max:preview-nav', listener)

    return () => ipcRenderer.removeListener('max:preview-nav', listener)
  },
  onOpenFolderRequested: callback => {
    const listener = () => callback()
    ipcRenderer.on('max:open-folder-requested', listener)

    return () => ipcRenderer.removeListener('max:open-folder-requested', listener)
  },
  onOpenUpdatesRequested: callback => {
    const listener = () => callback()
    ipcRenderer.on('max:open-updates', listener)

    return () => ipcRenderer.removeListener('max:open-updates', listener)
  },
  onDeepLink: callback => {
    const listener = (_event, payload) => callback(payload)
    ipcRenderer.on('max:deep-link', listener)

    return () => ipcRenderer.removeListener('max:deep-link', listener)
  },
  signalDeepLinkReady: () => ipcRenderer.invoke('max:deep-link-ready'),
  // A pop-out's Sign in to Max: the main window runs it (electron/cloud-signin-window.ts).
  requestCloudSignIn: () => ipcRenderer.send('max:cloud-signin:request'),
  takeCloudSignInRequest: () => ipcRenderer.invoke('max:cloud-signin:take'),
  onCloudSignInRequested: callback => {
    const listener = () => callback()
    ipcRenderer.on('max:cloud-signin:start', listener)

    return () => ipcRenderer.removeListener('max:cloud-signin:start', listener)
  },
  // The main window's sign-in succeeded: every window hears it (a parked Cloud machine redials).
  cloudSignInDone: () => ipcRenderer.send('max:cloud-signin:done'),
  onCloudSignedIn: callback => {
    const listener = () => callback()
    ipcRenderer.on('max:cloud-signin:signed-in', listener)

    return () => ipcRenderer.removeListener('max:cloud-signin:signed-in', listener)
  },
  probePluginRepo: payload => ipcRenderer.invoke('max:plugin:probe', payload),
  installDesktopPlugin: payload => ipcRenderer.invoke('max:plugin:installDesktop', payload),
  removeDesktopPlugin: payload => ipcRenderer.invoke('max:plugin:removeDesktop', payload),
  onWindowStateChanged: callback => {
    const listener = (_event, payload) => callback(payload)
    ipcRenderer.on('max:window-state-changed', listener)

    return () => ipcRenderer.removeListener('max:window-state-changed', listener)
  },
  onFocusSession: callback => {
    const listener = (_event, sessionId) => callback(sessionId)
    ipcRenderer.on('max:focus-session', listener)

    return () => ipcRenderer.removeListener('max:focus-session', listener)
  },
  onNotificationAction: callback => {
    const listener = (_event, payload) => callback(payload)
    ipcRenderer.on('max:notification-action', listener)

    return () => ipcRenderer.removeListener('max:notification-action', listener)
  },
  onNotificationActivate: callback => {
    const listener = (_event, payload) => callback(payload)
    ipcRenderer.on('max:notification-activate', listener)

    return () => ipcRenderer.removeListener('max:notification-activate', listener)
  },
  onExternalOpenFailed: callback => {
    const listener = (_event, payload) => callback(payload)
    ipcRenderer.on('max:external-open-failed', listener)

    return () => ipcRenderer.removeListener('max:external-open-failed', listener)
  },
  onPreviewFileChanged: callback => {
    const listener = (_event, payload) => callback(payload)
    ipcRenderer.on('max:preview-file-changed', listener)

    return () => ipcRenderer.removeListener('max:preview-file-changed', listener)
  },
  onBackendExit: callback => {
    const listener = (_event, payload) => callback(payload)
    ipcRenderer.on('max:backend-exit', listener)

    return () => ipcRenderer.removeListener('max:backend-exit', listener)
  },
  // Soft gateway-mode apply finished tearing down the primary backend. Renderer
  // should wipe session lists + re-dial without a window reload. `detail.profile`
  // names the one profile whose route moved (a plugin's setProfileBackend).
  onConnectionApplied: callback => {
    const listener = (_event, detail) => callback(detail && typeof detail === 'object' ? detail : {})
    ipcRenderer.on('max:connection:applied', listener)

    return () => ipcRenderer.removeListener('max:connection:applied', listener)
  },
  onPowerResume: callback => {
    const listener = () => callback()
    ipcRenderer.on('max:power-resume', listener)

    return () => ipcRenderer.removeListener('max:power-resume', listener)
  },
  // AC ↔ battery transitions; renderers slow their backstop polls on battery.
  getOnBattery: () => ipcRenderer.invoke('max:power-battery:get'),
  onBatteryChanged: callback => {
    const listener = (_event, onBattery) => callback(Boolean(onBattery))
    ipcRenderer.on('max:power-battery', listener)

    return () => ipcRenderer.removeListener('max:power-battery', listener)
  },
  // Whether the user is at this computer, by the OS idle clock where one is trustworthy.
  presence: {
    get: () => ipcRenderer.invoke('max:presence:get'),
    onChange: callback => {
      const listener = (_event, snapshot) => callback(snapshot)
      ipcRenderer.on('max:presence', listener)

      return () => ipcRenderer.removeListener('max:presence', listener)
    }
  },
  onBootProgress: callback => {
    const listener = (_event, payload) => callback(payload)
    ipcRenderer.on('max:boot-progress', listener)

    return () => ipcRenderer.removeListener('max:boot-progress', listener)
  },
  // First-launch bootstrap progress -- emitted by the install.ps1 stage
  // runner in main.ts (apps/desktop/electron/bootstrap-runner.ts).
  // Renderer's install overlay subscribes to live events and queries the
  // current snapshot via getBootstrapState() to recover after a devtools
  // reload mid-bootstrap.
  getBootstrapState: () => ipcRenderer.invoke('max:bootstrap:get'),
  probeLocalBackend: () => ipcRenderer.invoke('max:local-backend:probe'),
  continueBootstrapLocal: () => ipcRenderer.invoke('max:bootstrap:continue-local'),
  recycleBackend: profile => ipcRenderer.invoke('max:backend:recycle', profile),
  resetBootstrap: () => ipcRenderer.invoke('max:bootstrap:reset'),
  updateHold: {
    recheck: () => ipcRenderer.invoke('max:update-hold:recheck'),
    quit: () => ipcRenderer.invoke('max:update-hold:quit'),
    startAnyway: (request: { holdId: string; confirmed: true }) =>
      ipcRenderer.invoke('max:update-hold:start-anyway', request)
  },
  repairBootstrap: () => ipcRenderer.invoke('max:bootstrap:repair'),
  cancelBootstrap: () => ipcRenderer.invoke('max:bootstrap:cancel'),
  onBootstrapEvent: callback => {
    const listener = (_event, payload) => callback(payload)
    ipcRenderer.on('max:bootstrap:event', listener)

    return () => ipcRenderer.removeListener('max:bootstrap:event', listener)
  },
  getVersion: (scope?: { connectionId?: string; profile?: string }) => ipcRenderer.invoke('max:version', scope),
  relaunchApp: () => ipcRenderer.invoke('max:app:relaunch'),
  getMachineProfile: () => ipcRenderer.invoke('max:machine:profile'),
  getRemoteDisplayReason: () => ipcRenderer.invoke('max:get-remote-display-reason'),
  uninstall: {
    summary: () => ipcRenderer.invoke('max:uninstall:summary'),
    run: mode => ipcRenderer.invoke('max:uninstall:run', { mode }),
    openAppsSettings: () => ipcRenderer.invoke('max:uninstall:openAppsSettings')
  },
  updates: {
    check: opts => ipcRenderer.invoke('max:updates:check', opts),
    apply: opts => ipcRenderer.invoke('max:updates:apply', opts),
    setChannel: name => ipcRenderer.invoke('max:updates:channel:set', name),
    getPrestage: () => ipcRenderer.invoke('max:updates:prestage:get'),
    setPrestage: enabled => ipcRenderer.invoke('max:updates:prestage:set', enabled),
    onStatus: callback => {
      const listener = (_event, payload) => callback(payload)
      ipcRenderer.on('max:updates:status', listener)

      return () => ipcRenderer.removeListener('max:updates:status', listener)
    },
    onProgress: callback => {
      const listener = (_event, payload) => callback(payload)
      ipcRenderer.on('max:updates:progress', listener)

      return () => ipcRenderer.removeListener('max:updates:progress', listener)
    },
    takePendingRun: () => ipcRenderer.invoke('max:updates:metric:take'),
    ackPendingRun: sent => ipcRenderer.invoke('max:updates:metric:ack', sent),
    onPendingRun: callback => {
      const listener = () => callback()
      ipcRenderer.on('max:updates:metric:pending', listener)

      return () => ipcRenderer.removeListener('max:updates:metric:pending', listener)
    }
  },
  desktopMetrics: {
    setEnabled: (on, profile) => ipcRenderer.invoke('max:desktop-metrics:set-enabled', on, profile),
    takeRendererCrashes: () => ipcRenderer.invoke('max:desktop-metrics:crash:take'),
    ackRendererCrashes: sent => ipcRenderer.invoke('max:desktop-metrics:crash:ack', sent)
  },
  themes: {
    fetchMarketplace: id => ipcRenderer.invoke('max:vscode-theme:fetch', id),
    searchMarketplace: query => ipcRenderer.invoke('max:vscode-theme:search', query)
  },
  // Find-in-page (Ctrl/Cmd+F): delegates to Electron's
  // webContents.findInPage on the IPC sender's window so a Cmd+F pressed
  // in a secondary session window searches THAT window, not the primary.
  // `onFoundInPage` returns the unsubscribe fn; the renderer wires it via
  // `initFindInPageListener` in store/find-in-page.ts and tears it down
  // when the FindBar unmounts.
  findInPage: (query, options) => ipcRenderer.invoke('max:find-in-page', query, options),
  stopFindInPage: () => ipcRenderer.invoke('max:stop-find-in-page'),
  onFoundInPage: callback => {
    const listener = (_event, result) => callback(result)
    ipcRenderer.on('max:found-in-page', listener)

    return () => ipcRenderer.removeListener('max:found-in-page', listener)
  },
  // Main-process `before-input-event` forwards Ctrl/Cmd+F here so renderer
  // can open the FindBar even when the GTK compositor has already grabbed
  // the chord at the windowing layer (#81727).
  onOpenFindBarRequested: callback => {
    const listener = () => callback()
    ipcRenderer.on('max:open-find-bar', listener)

    return () => ipcRenderer.removeListener('max:open-find-bar', listener)
  }
})