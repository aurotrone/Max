/**
 * @max belongs to the default bot only while its source has no real
 * (pre-reservation) `max` profile. With one, the roster shows exactly one
 * @max — the real profile — and the default answers to @default, so a
 * typed @max reaches the same profile the backend's message_agent does.
 */

import { describe, expect, it, vi } from 'vitest'

import { botHandle, botMentionTag, claimDefaultHandles, mergeMultiSourceRoster, resolveRosterMentions } from './data'
import { previewKind } from './row-helpers'
import type { RosterRow } from './types'

vi.mock('@max/plugin-sdk', async () => {
  const { atom } = await import('nanostores')

  return { atom, host: {}, queryClient: undefined, useQuery: vi.fn(), useValue: vi.fn() }
})

vi.mock('./shared', () => ({ getPluginCtx: () => null, ID: 'max-bots' }))

function roster(names: string[]): RosterRow[] {
  const local = { profiles: names.map(name => ({ name })) }

  // What Electron's buildAgentRoster reports for a single local source: bare-name handles.
  const union = {
    agents: names.map(profile => ({
      connectionId: 'local',
      connectionKind: 'local' as const,
      connectionLabel: 'This device',
      handle: profile,
      profile,
      targetProfile: profile
    })),
    primaryConnectionId: 'local'
  }

  return mergeMultiSourceRoster(local, union, 'local').profiles as RosterRow[]
}

describe('the @max handle', () => {
  it.each([
    [['default', 'researcher'], 'default'],
    [['default', 'max', 'researcher'], 'max']
  ])('roster %j shows one @max and a typed @max reaches %s', (names, owner) => {
    const rows = roster(names)
    const handles = rows.map(row => botHandle(row.name, row))

    expect(handles.filter(handle => handle === 'max')).toHaveLength(1)
    expect(rows.map(row => botMentionTag(row)).filter(tag => tag === 'max')).toHaveLength(1)
    expect(resolveRosterMentions('@max ping', rows, { name: 'researcher' }).map(row => row.name)).toEqual([owner])
  })

  it('names the default @default once a real max profile holds the handle', () => {
    const rows = roster(['default', 'max', 'researcher'])
    const byName = Object.fromEntries(rows.map(row => [row.name, botHandle(row.name, row)]))

    expect(byName).toEqual({ default: 'default', max: 'max', researcher: 'researcher' })
    expect(resolveRosterMentions('@default ping', rows, { name: 'researcher' }).map(row => row.name)).toEqual(['default'])
  })

  it('keeps each source separate: a remote max profile does not rename the local default', () => {
    const rows = claimDefaultHandles<Partial<RosterRow>>([
      { connectionId: 'local', name: 'default' },
      { connectionId: 'mini', name: 'default' },
      { connectionId: 'mini', name: 'max' }
    ])

    expect(rows.map(row => botHandle(String(row.name), row))).toEqual(['max', 'default', 'max'])
  })

  it("never lets a source's stale 'max' handle on its default answer @max", () => {
    // An older backend labels its default @max even beside a real max profile.
    const rows = claimDefaultHandles<RosterRow>([
      { connectionId: 'mini', handle: 'max', name: 'default', remoteSource: true },
      { connectionId: 'mini', handle: 'max', name: 'max', remoteSource: true },
      { connectionId: 'local', name: 'researcher' }
    ])

    expect(resolveRosterMentions('@max ping', rows, { name: 'researcher' }).map(row => row.name)).toEqual(['max'])
  })

  it('names a DM sender in a row preview by its roster handle', () => {
    const rows = claimDefaultHandles<RosterRow>(
      ['default', 'max', 'researcher'].map(name => ({ connectionId: 'local', name }))
    )

    const sender = (name: string, list: RosterRow[]) =>
      previewKind(`Message from 🤖 ${name} (@x): hi`, list, 'local').fromBot

    expect([sender('default', rows), sender('max', rows)]).toEqual(['default', 'max'])
    // No real max profile: the default is still @max (#89484).
    expect(sender('default', claimDefaultHandles<RosterRow>([{ connectionId: 'local', name: 'default' }]))).toBe(
      'max'
    )
  })
})
