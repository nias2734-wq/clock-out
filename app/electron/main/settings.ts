import { prunedCleared } from '@shared/schedule'
import { DEFAULT_SETTINGS, RUN_MODES } from '@shared/types'
import type { AppSettings, RunMode } from '@shared/types'

import { keepBroken, readTextIfAny, writeAtomic } from './fsSafe'
import { log } from './log'
import { paths } from './paths'

let current: AppSettings | undefined

function merge(saved: Partial<AppSettings>): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    statusBar: { ...DEFAULT_SETTINGS.statusBar, ...saved.statusBar },
    workHours: { ...DEFAULT_SETTINGS.workHours, ...saved.workHours },
    alignPing: { ...DEFAULT_SETTINGS.alignPing, ...saved.alignPing },
    revive: { ...DEFAULT_SETTINGS.revive, ...saved.revive },
    permission: { ...DEFAULT_SETTINGS.permission, ...saved.permission },
    remote: { ...DEFAULT_SETTINGS.remote, ...saved.remote },
    runMode: mergeRunMode(saved.runMode),
    cleanup: mergeCleanup(saved.cleanup),
    doneCleared: mergeCleared(saved.doneCleared),
  }
}

// a hand-edited file may hold a non-number time: dropped instead of hiding every done row or none
function mergeCleared(saved: unknown): Record<string, number> {
  const cleared: Record<string, number> = {}
  if (typeof saved !== 'object' || saved === null) return cleared
  for (const [id, at] of Object.entries(saved)) if (typeof at === 'number' && Number.isFinite(at)) cleared[id] = at
  return cleared
}

// an empty number box or a hand-edited file gives 0 or NaN: fall back to the default instead of stopping sessions at once
function mergeCleanup(saved: Partial<AppSettings['cleanup']> | undefined): AppSettings['cleanup'] {
  const minutes = Number(saved?.idleMinutes)
  return {
    auto: typeof saved?.auto === 'boolean' ? saved.auto : DEFAULT_SETTINGS.cleanup.auto,
    idleMinutes: Number.isFinite(minutes) && minutes >= 1 ? Math.min(Math.round(minutes), 24 * 60) : DEFAULT_SETTINGS.cleanup.idleMinutes,
  }
}

// an unknown mode name (hand-edited file) falls back to the default instead of reaching the run watcher
function mergeRunMode(saved: Partial<AppSettings['runMode']> | undefined): AppSettings['runMode'] {
  const isMode = (m: unknown): m is RunMode => RUN_MODES.includes(m as RunMode)
  const sessions: Record<string, RunMode> = {}
  for (const [id, m] of Object.entries(saved?.sessions ?? {})) if (isMode(m)) sessions[id] = m
  const chosen = saved?.default
  return { default: isMode(chosen) ? chosen : DEFAULT_SETTINGS.runMode.default, sessions }
}

export function getSettings(): AppSettings {
  if (current !== undefined) return current
  let text: string | undefined
  // locked: the defaults for now, not remembered, so the next call reads the file again
  try { text = readTextIfAny(paths.appSettings) } catch (err) { log(`SETTINGS read failed ${String(err)}`); return { ...DEFAULT_SETTINGS } }
  try {
    // a BOM (PowerShell's Out-File writes one) would make JSON.parse throw and silently reset every setting
    current = text === undefined ? { ...DEFAULT_SETTINGS } : merge(JSON.parse(text.replace(/^\uFEFF/, '')) as Partial<AppSettings>)
  } catch {
    keepBroken(paths.appSettings)
    log('SETTINGS not valid JSON: defaults in use, the old file kept as app-settings.json.broken')
    current = { ...DEFAULT_SETTINGS }
  }
  return current
}

// False while the settings file is there but cannot be read: getSettings gives the defaults then, and nothing is saved over the file
export function canSaveSettings(): boolean {
  getSettings()
  return current !== undefined
}

// What is in force after the call: unchanged when it could not be saved
export function setSettings(patch: Partial<AppSettings>): AppSettings {
  const before = getSettings()
  if (current === undefined) { log('SETTINGS not saved: the file could not be read'); return before }
  const merged = merge({ ...before, ...patch })
  const next = { ...merged, doneCleared: prunedCleared(merged.doneCleared, Date.now()) }
  writeAtomic(paths.appSettings, JSON.stringify(next, null, 2))
  current = next
  return next
}
