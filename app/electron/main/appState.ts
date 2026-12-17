import type { AppSessionState, AppState } from '@shared/types'

import { keepBroken, readTextIfAny, writeAtomic } from './fsSafe'
import { paths } from './paths'

// <config>/clock-out/app-state.json: what the app keeps per session (bgSince, wake attempts, hidden jobs …).
// Only this module writes it; the plugin's session files (sessions/<id>.json) are the plugin's: the app reads them and
// deletes those of sessions that ended long ago with nothing left (cleanup.ts pruneSessionFiles), nothing else.
// A write goes to a temporary file first and then replaces the old one, so a reader never sees half a file.

const REQUESTS_KEPT = 200

const empty = (): AppState => ({ version: 1, sessions: {} })

function parseState(text: string): AppState | undefined {
  try {
    const parsed = JSON.parse(text.replace(/^\uFEFF/, '')) as Partial<AppState>
    if (parsed.version !== 1 || typeof parsed.sessions !== 'object' || parsed.sessions === null) return undefined
    return { version: 1, sessions: parsed.sessions, requestsDone: Array.isArray(parsed.requestsDone) ? parsed.requestsDone.filter(x => typeof x === 'string') : undefined }
  } catch {
    return undefined
  }
}

let lastText: string | undefined   // the file as last read or written: stands in while the file is locked

function stateText(): string | undefined {
  try { lastText = readTextIfAny(paths.appState) } catch (err) { if (lastText === undefined) throw err }
  return lastText
}

// A missing, broken or foreign file reads as empty (the wake guards then start over; nothing is lost from the plugin's files)
export function readAppState(): AppState {
  try { return parseState(stateText() ?? '') ?? empty() } catch { return empty() }
}

// Read, change, write in one synchronous step (no other code of this process runs in between). Throws, and writes nothing,
// when the file is locked and was never read: an empty state written then would drop every session's record.
export function updateAppState(change: (state: AppState) => void): AppState {
  const text = stateText()
  const state = parseState(text ?? '')
  if (state === undefined && text !== undefined) keepBroken(paths.appState)
  const next = state ?? empty()
  change(next)
  const written = JSON.stringify(next, null, 2)
  writeAtomic(paths.appState, written)
  lastText = written
  return next
}

export function sessionState(sessionId: string): AppSessionState {
  return readAppState().sessions[sessionId] ?? {}
}

// Merges fields into one session's entry; a field given as undefined is removed
export function patchSession(sessionId: string, patch: Partial<AppSessionState>): AppSessionState {
  let out: AppSessionState = {}
  updateAppState(state => {
    const next: AppSessionState = { ...(state.sessions[sessionId] ?? {}), ...patch }
    for (const key of Object.keys(next) as (keyof AppSessionState)[]) if (next[key] === undefined) delete next[key]
    state.sessions[sessionId] = next
    out = next
  })
  return out
}

// A plugin request id carried out: true when it was new (false = the same request again, to be ignored)
export function markRequestDone(id: string): boolean {
  let isNew = false
  updateAppState(state => {
    const done = state.requestsDone ?? []
    isNew = !done.includes(id)
    if (isNew) state.requestsDone = [...done, id].slice(-REQUESTS_KEPT)
  })
  return isNew
}

export function isRequestDone(id: string): boolean {
  return readAppState().requestsDone?.includes(id) === true
}
