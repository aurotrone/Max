import { vi } from 'vitest'

import type { MaxApiRequest } from '@/global'

/** Install a fake `window.maxDesktop.api`, the preload bridge every REST helper sends through. */
export function installRestBridge(answer: (request: MaxApiRequest) => object) {
  const api = vi.fn(async (request: MaxApiRequest) => answer(request))

  Object.defineProperty(window, 'maxDesktop', { configurable: true, value: { api }, writable: true })

  return api
}
