import { describe, expect, it } from 'vitest'

import { isMaxCloudUrl } from './max-cloud'

describe('isMaxCloudUrl', () => {
  it('recognises production and staging agent hosts, nothing else', () => {
    expect(isMaxCloudUrl('https://ares-3009.agents.max.cc.cd')).toBe(true)
    expect(isMaxCloudUrl('https://ares--app.agents.staging-nousresearch.com/')).toBe(true)
    expect(isMaxCloudUrl('https://agents.max.cc.cd.evil.example')).toBe(false)
    expect(isMaxCloudUrl('https://my-box.tailnet.ts.net')).toBe(false)
    expect(isMaxCloudUrl('not a url')).toBe(false)
    expect(isMaxCloudUrl(undefined)).toBe(false)
  })
})
