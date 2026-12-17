import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

import { beforeEach, describe, expect, it, vi } from 'vitest'

const fault = vi.hoisted(() => ({ isLocked: false }))
vi.mock('./fsSafe', async importOriginal => {
  const real = await importOriginal<typeof import('./fsSafe')>()
  const busy = () => { if (fault.isLocked) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }) }
  return { ...real, readText: (p: string) => { busy(); return real.readText(p) }, readTextIfAny: (p: string) => { if (fault.isLocked) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }); return real.readTextIfAny(p) } }
})
vi.mock('./log', () => ({ log: () => undefined }))
vi.mock('./paths', async () => {
  const { mkdtempSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const root = mkdtempSync(join(tmpdir(), 'clockout-settings-'))
  return { paths: { root, appSettings: join(root, 'app-settings.json'), appState: join(root, 'app-state.json'), remoteState: join(root, 'remote.json') } }
})

import { paths } from './paths'

// a fresh copy of the modules: both keep what they read
async function fresh() { vi.resetModules(); return { settings: await import('./settings'), state: await import('./appState'), remote: await import('./remoteState') } }

describe('a settings or state file that cannot be read', () => {
  beforeEach(() => { fault.isLocked = false; mkdirSync(paths.root, { recursive: true }) })

  it('locked settings are not replaced by the defaults, and are read again later', async () => {
    const text = JSON.stringify({ permission: { mode: 'bypass' }, launchAtLogin: true })
    writeFileSync(paths.appSettings, text)
    const { settings } = await fresh()
    fault.isLocked = true
    expect(settings.canSaveSettings()).toBe(false)
    expect(settings.setSettings({ theme: 'dark' }).theme).toBe(settings.getSettings().theme)   // what is in force, not the dropped choice
    expect(readFileSync(paths.appSettings, 'utf8')).toBe(text)
    fault.isLocked = false
    expect(settings.getSettings()).toMatchObject({ launchAtLogin: true, permission: { mode: 'bypass' } })
  })

  it('broken settings are kept beside the new ones', async () => {
    writeFileSync(paths.appSettings, '{"launchAtLogin":tr')
    const { settings } = await fresh()
    settings.setSettings({ ...settings.getSettings() })
    expect(readFileSync(`${paths.appSettings}.broken`, 'utf8')).toBe('{"launchAtLogin":tr')
    expect(() => JSON.parse(readFileSync(paths.appSettings, 'utf8')) as unknown).not.toThrow()
  })

  it('a locked app-state is never written over with an empty one', async () => {
    const text = JSON.stringify({ version: 1, sessions: { a: { bgSince: 1 } } })
    writeFileSync(paths.appState, text)
    const { state } = await fresh()
    fault.isLocked = true
    expect(() => state.patchSession('b', { bgSince: 2 })).toThrow()
    expect(readFileSync(paths.appState, 'utf8')).toBe(text)
    fault.isLocked = false
    state.patchSession('b', { bgSince: 2 })
    expect(Object.keys(state.readAppState().sessions)).toEqual(['a', 'b'])
  })

  it('a locked remote.json keeps the session id, and takes the change once it can be written', async () => {
    writeFileSync(paths.remoteState, JSON.stringify({ sessionId: 'remote-1', startedAt: 5 }))
    const { remote } = await fresh()
    fault.isLocked = true
    remote.patchRemoteState({ toStop: [{ id: 'remote-1', at: 9 }] })
    expect(JSON.parse(readFileSync(paths.remoteState, 'utf8'))).toEqual({ sessionId: 'remote-1', startedAt: 5 })
    expect(remote.readRemoteState().toStop).toHaveLength(1)
    fault.isLocked = false
    remote.flushRemoteState()
    expect(JSON.parse(readFileSync(paths.remoteState, 'utf8'))).toEqual({ sessionId: 'remote-1', startedAt: 5, toStop: [{ id: 'remote-1', at: 9 }] })
  })
})
