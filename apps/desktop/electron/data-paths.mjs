// data-paths.mjs — the pure path-resolution core, shared by the desktop app
// (via data-paths.ts, a typed re-export) and the CI smoke driver (which runs
// under Node's type-stripping and therefore cannot import the app's
// extensionless TypeScript directly). No Electron imports here; only node:path.
//
// data-paths.ts re-exports these names and adds the TypeScript-facing
// `MaxHomeOptions` interface. Keep the two in lockstep: every behavior in
// this file is exercised by data-paths.test.ts through the re-export.

import path from 'node:path'

/** A MAX_HOME rooted inside a `profiles/` directory names the profile's
 * parent (the home), not the profile directory itself. */
function normalizeMaxHomeRoot(maxHome, pathModule) {
  if (!maxHome) {
    return maxHome
  }
  const resolved = pathModule.resolve(String(maxHome))
  const parent = pathModule.dirname(resolved)
  if (pathModule.basename(parent).toLowerCase() === 'profiles') {
    return pathModule.dirname(parent)
  }
  return resolved
}

export function platformDefaultMaxHome(home, env = process.env, platform = process.platform) {
  const suffix = env.MAX_DATA_DIR_SUFFIX || ''
  if (platform === 'win32') {
    const base = (env.LOCALAPPDATA || '').trim() || path.win32.join(home, 'AppData', 'Local')
    return path.win32.join(base, 'max') + suffix
  }
  return path.posix.join(home, '.max') + suffix
}

export function resolveDesktopUserData(defaultPath, env = process.env) {
  return env.MAX_DESKTOP_USER_DATA_DIR
    ? path.resolve(env.MAX_DESKTOP_USER_DATA_DIR)
    : defaultPath + (env.MAX_DATA_DIR_SUFFIX || '')
}

export function resolveDesktopMaxHome({ home, env = process.env, platform = process.platform, directoryExists = () => false, readWindowsHome = () => null }) {
  const paths = platform === 'win32' ? path.win32 : path.posix
  if (env.MAX_HOME) {
    return normalizeMaxHomeRoot(env.MAX_HOME, paths)
  }
  // Fresh-install rehearsals must not touch the real Max home.
  if (env.MAX_DESKTOP_USER_DATA_DIR) {
    return paths.join(paths.resolve(env.MAX_DESKTOP_USER_DATA_DIR), 'max-home')
  }
  if (platform === 'win32' && env.MAX_HOME === undefined) {
    // Explorer can miss setx changes. An explicit empty value opts out of that fallback.
    const registryHome = readWindowsHome()
    if (registryHome) {
      return normalizeMaxHomeRoot(registryHome, paths)
    }
  }
  const defaultHome = platformDefaultMaxHome(home, env, platform)
  // Keep the legacy migration for ordinary installs, not isolated suffix runs.
  if (platform === 'win32' && !env.MAX_DATA_DIR_SUFFIX) {
    const legacy = paths.join(home, '.max')
    if (!directoryExists(defaultHome) && directoryExists(legacy)) {
      return legacy
    }
  }
  return defaultHome
}
