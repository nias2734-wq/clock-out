import { existsSync, mkdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { beforeEach, describe, expect, it, vi } from 'vitest'

// `claude stop` answers with this exit code; each call is recorded
const claude = vi.hoisted(() => ({ calls: [] as string[][], code: 0 }))
vi.mock('./revive', async importOriginal => ({ ...(await importOriginal<object>()), notice: () => undefined, runClaude: async (args: string[]) => { claude.calls.push(args); return { code: claude.code, output: '' } } }))

vi.mock('electron', () => ({ Notification: class { show() { /* none */ } }, shell: {} }))
vi.mock('./log', () => ({ log: () => undefined }))
vi.mock('./paths', async () => {
  const { mkdtempSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const root = mkdtempSync(join(tmpdir(), 'clockout-remote-'))
  return { paths: { root, requestsDir: join(root, 'requests'), appState: join(root, 'app-state.json'), inboxDir: join(root, 'inbox'), sessionsDir: join(root, 'sessions'), liveSessionsDir: join(root, 'live'), remoteState: join(root, 'remote.json'), appSettings: join(root, 'app-settings.json'), overview: join(root, 'overview.json'), configDir: root, remoteDir: join(root, 'remote'), log: join(root, 'app.log') } }
})

import { paths } from './paths'
import { DEFAULT_SETTINGS } from '@shared/types'

import { ensureRemote, onRemoteSettings, pendingRequests, stopQueued } from './remote'
import { patchRemoteState, readRemoteState } from './remoteState'
import { setSettings } from './settings'

describe('pendingRequests', () => {
  it('oldest requestedAt first; a file being written is left for the next read, an old unreadable one removed', () => {
    mkdirSync(paths.requestsDir, { recursive: true })
    const now = Date.now()
    const put = (name: string, text: string) => writeFileSync(join(paths.requestsDir, name), text)
    put('s1.b.json', JSON.stringify({ id: 'b', kind: 'wake', sessionId: 's1', requestedAt: now - 1_000 }))
    put('s1.a.json', JSON.stringify({ id: 'a', kind: 'wake', sessionId: 's1', requestedAt: now - 5_000 }))
    put('s2.json', JSON.stringify({ kind: 'openRemote', sessionId: 's2', requestedAt: now - 3_000 }))   // before 0.13: no id
    put('s3.c.json.tmp', '{')
    put('s3.d.json', '{"id":"d","kind":')                                                            // half written, just now
    put('s3.e.json', '{"id":"e"')
    utimesSync(join(paths.requestsDir, 's3.e.json'), new Date(now - 60_000), new Date(now - 60_000))   // unreadable for a minute
    put('s4.f.json', JSON.stringify({ id: 'f', kind: 'wake', sessionId: 's4', requestedAt: now - 25 * 3_600_000 }))
    const got = pendingRequests(now)
    expect(got.map(r => r.id)).toEqual(['a', 's2.json', 'b'])
    expect(existsSync(join(paths.requestsDir, 's3.d.json'))).toBe(true)
    expect(existsSync(join(paths.requestsDir, 's3.e.json'))).toBe(false)
    expect(existsSync(join(paths.requestsDir, 's4.f.json'))).toBe(false)
    expect(existsSync(join(paths.requestsDir, 's3.c.json.tmp'))).toBe(true)
  })
})

describe('stopping the remote jobs session', () => {
  const ID = 'aaaa0000-0000-4000-8000-000000000001'
  const on = { ...DEFAULT_SETTINGS, remote: { ...DEFAULT_SETTINGS.remote, enabled: true } }
  const off = { ...on, remote: { ...on.remote, enabled: false } }
  const record = join(paths.liveSessionsDir, '1.json')
  beforeEach(() => {
    claude.calls.length = 0
    claude.code = 0
    mkdirSync(paths.liveSessionsDir, { recursive: true })
    writeFileSync(record, JSON.stringify({ pid: process.pid, sessionId: ID, kind: 'bg' }))
    patchRemoteState({ sessionId: ID, startingId: undefined, toStop: undefined })
  })

  it('a stop that failed is tried again until the session is gone; its id stays for the next time', async () => {
    onRemoteSettings(on, off)
    claude.code = 1
    await stopQueued()
    await stopQueued()
    expect(claude.calls).toEqual([['stop', 'aaaa0000'], ['stop', 'aaaa0000']])
    rmSync(record)
    await stopQueued(Date.now() + 61_000)
    expect(readRemoteState().toStop).toEqual([])
    expect(readRemoteState().sessionId).toBe(ID)
  })

  it('turned off while it starts: the session that comes up later is stopped', async () => {
    patchRemoteState({ sessionId: undefined, startingId: 'aaaa0000' })
    rmSync(record)
    onRemoteSettings(on, off)
    await stopQueued()
    expect(claude.calls).toEqual([])
    writeFileSync(record, JSON.stringify({ pid: process.pid, sessionId: ID, kind: 'bg' }))
    await stopQueued()
    expect(claude.calls).toEqual([['stop', 'aaaa0000']])
  })

  it('turned on again before the stop: it is kept', async () => {
    onRemoteSettings(on, off)
    onRemoteSettings(off, on)
    await stopQueued()
    expect(claude.calls).toEqual([])
  })

  it('a new permission drops the old session from the state and still stops it', async () => {
    onRemoteSettings(on, { ...on, remote: { ...on.remote, permission: 'bypass' } })
    expect(readRemoteState().sessionId).toBeUndefined()
    await stopQueued()
    expect(claude.calls).toEqual([['stop', 'aaaa0000']])
  })

  it('a request that waited through a restart or a sleep is tried before it is given up', async () => {
    const id = 'bbbb0000-0000-4000-8000-000000000002'
    writeFileSync(record, JSON.stringify({ pid: process.pid, sessionId: id, kind: 'bg' }))
    patchRemoteState({ toStop: [{ id, at: Date.now() - 15 * 60_000 }] })
    claude.code = 1
    for (let i = 0; i < 3; i++) await stopQueued()
    expect(claude.calls).toHaveLength(3)
    expect(readRemoteState().toStop).toHaveLength(1)
    await stopQueued()
    expect(claude.calls).toHaveLength(3)
    expect(readRemoteState().toStop).toEqual([])
  })

  it('a session that comes up late with the permission of before is stopped, not taken', async () => {
    setSettings({ remote: { ...on.remote, permission: 'work' } })
    patchRemoteState({ sessionId: undefined, startingId: 'aaaa0000', startingPermission: 'bypass', toStop: undefined })
    claude.code = 1   // no new start succeeds here
    await ensureRemote()
    expect(readRemoteState().sessionId).toBeUndefined()
    expect(readRemoteState().toStop?.map(x => x.id)).toEqual([ID])
  })

  it('a start that was still under way when remote was turned off is stopped', async () => {
    setSettings({ remote: off.remote })
    rmSync(record)
    patchRemoteState({ sessionId: undefined, startingId: 'aaaa0000', startingPermission: 'work', toStop: undefined })
    await ensureRemote()
    expect(readRemoteState().startingId).toBeUndefined()
    expect(readRemoteState().toStop?.map(x => x.id)).toEqual(['aaaa0000'])
  })
})
