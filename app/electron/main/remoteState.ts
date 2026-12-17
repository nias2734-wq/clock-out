import type { PermissionMode } from '@shared/types'

import { readText, readTextIfAny, writeAtomic } from './fsSafe'
import { log } from './log'
import { paths } from './paths'

// <config>/clock-out/remote.json: which session is the remote jobs session. Written here, read by the plugin
// (hooks/remote.ts) to know where to send replies and finished-job notices.
export type RemoteState = {
  sessionId?: string
  startedAt?: number
  startingId?: string                      // short id of a start whose session has not shown up in the live records yet
  startingPermission?: PermissionMode      // the permission that start was given
  toStop?: { id: string; at: number }[]    // sessions to stop (turned off, or replaced by a new permission), kept until they are gone
}

let last: RemoteState = {}              // the file as last read or written
let held: Partial<RemoteState> = {}     // changes a locked file did not take yet: part of every read, written by the next change or tick

function load(isPatient: boolean): boolean {
  let text: string | undefined
  try { text = isPatient ? readTextIfAny(paths.remoteState) : readText(paths.remoteState) } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') return false
  }
  try { last = text === undefined ? {} : JSON.parse(text.replace(/^\uFEFF/, '')) as RemoteState } catch { last = {} }
  return true
}

// Read for every session in a list, so it does not wait for a locked file: what was last read stands in
export function readRemoteState(): RemoteState {
  load(false)
  return { ...last, ...held }
}

// Writes the changes not on disk yet. A file that cannot be read is not written over: they wait for the next call (remote.ts tick)
export function flushRemoteState(): void {
  if (Object.keys(held).length === 0 || !load(true)) return
  const next = { ...last, ...held }
  try { writeAtomic(paths.remoteState, JSON.stringify(next, null, 2)) } catch (err) { log(`REMOTE state not written yet ${String(err)}`); return }
  last = next
  held = {}
}

export function patchRemoteState(patch: Partial<RemoteState>): void {
  held = { ...held, ...patch }
  flushRemoteState()
}

export function isRemoteSession(sessionId: string): boolean {
  return readRemoteState().sessionId === sessionId
}
