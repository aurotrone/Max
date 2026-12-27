/**
 * `servedByMaxCloud` is what tells a Webapp tab its own (`local`) agents are Max Cloud
 * machines: only a browser-hosted tab on a Max Cloud origin qualifies.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

const platform = vi.hoisted(() => ({ browser: true }))

vi.mock('@/lib/platform', () => ({ isBrowserHostedDesktop: () => platform.browser }))

import { servedByMaxCloud } from './max-cloud-host'

function at(origin: string, browser = true) {
  platform.browser = browser
  vi.stubGlobal('window', { location: { origin } })
}

afterEach(() => {
  vi.unstubAllGlobals()
  platform.browser = true
})

describe('servedByMaxCloud', () => {
  it('is true for a Webapp served by a production or staging Max Cloud agent', () => {
    at('https://my-bot.agents.max.cc.cd')
    expect(servedByMaxCloud()).toBe(true)
    at('https://my-bot.agents.staging-nousresearch.com')
    expect(servedByMaxCloud()).toBe(true)
  })

  it('is false for a self-hosted Webapp', () => {
    at('https://my-box.example.com')
    expect(servedByMaxCloud()).toBe(false)
    at('http://localhost:8765')
    expect(servedByMaxCloud()).toBe(false)
  })

  it('is false in native Desktop', () => {
    at('https://my-bot.agents.max.cc.cd', false)
    expect(servedByMaxCloud()).toBe(false)
  })
})
