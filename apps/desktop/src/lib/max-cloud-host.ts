/**
 * The Webapp tab is served BY a Max Cloud agent (its own origin is the
 * agent). Cloud then owns every update: the app itself comes from that agent.
 * Kept free of the session store so low-level modules (notifications, the
 * settings manifest) can ask it without an import cycle.
 */

import { isMaxCloudUrl } from '@max/shared'

import { isBrowserHostedDesktop } from '@/lib/platform'

export function servedByMaxCloud(): boolean {
  return typeof window !== 'undefined' && isBrowserHostedDesktop() && isMaxCloudUrl(window.location.origin)
}
