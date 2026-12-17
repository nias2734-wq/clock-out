import type { EngineInterface, SessionEndInput, SessionStartInput } from 'claude-code'

import { syncCronList } from './jobs'
import { clockOutPaths } from './paths'
import { recoverRenewal } from './reregister'
import { applyRun, isRunPending } from './runs'
import type { SessionFile } from './schema'
import { touchStamp, updateOwnSession } from './sessionFile'

const HEARTBEAT_MS = 60_000
const CRONLIST_SYNC_DELAY_MS = 3_000   // let the session finish starting before the first tool call

type LiveRecord = { pid?: number; kind?: 'interactive' | 'background'; name?: string }

// Claude Code writes <configDir>/sessions/<pid>.json for every running session: { pid, sessionId, kind, name, ... }.
// Reading it is the only way a module learns whether it runs in a background session.
// Two processes can run one session (a background one, and the same session resumed in a terminal): the newest record is taken
// as this process's, the pids of the others are in `others`.
async function findLiveRecord($: EngineInterface, sessionId: string): Promise<LiveRecord & { others: number[] }> {
  const found: (LiveRecord & { startedAt: number })[] = []
  try {
    const paths = await clockOutPaths($)
    const entries = await $.fs.list(paths.liveSessionsDir)
    for (const entry of entries) {
      if (entry.kind !== 'file' || !entry.name.endsWith('.json')) continue
      try {
        const text = await $.fs.read(`${paths.liveSessionsDir}/${entry.name}`)
        if (typeof text !== 'string') continue
        const record = JSON.parse(text) as { pid?: number; sessionId?: string; kind?: string; name?: string; startedAt?: number }
        if (record.sessionId !== sessionId) continue
        const kind = record.kind === 'bg' || record.kind === 'background' ? 'background' : record.kind === 'interactive' ? 'interactive' : undefined
        found.push({ pid: record.pid, kind, name: record.name, startedAt: typeof record.startedAt === 'number' ? record.startedAt : 0 })
      } catch {
        // a half-written record: skip it
      }
    }
  } catch {
    // no sessions dir (older build, or a -p run): fine
  }
  const [own, ...rest] = found.sort((a, b) => b.startedAt - a.startedAt)
  return { pid: own?.pid, kind: own?.kind, name: own?.name, others: rest.flatMap(r => (r.pid !== undefined && r.pid !== own?.pid ? [r.pid] : [])) }
}

// Whether a process runs; true when it cannot be told
async function isProcessUp($: EngineInterface, pid: number): Promise<boolean> {
  try {
    const ran = await $.process.run(['tasklist', '/FI', `PID eq ${pid}`, '/NH', '/FO', 'CSV'], { timeoutMs: 10_000 })
    if (ran.exitCode === 0) return ran.stdout.includes(`"${pid}"`)
  } catch {
    // not Windows
  }
  try { return (await $.process.run(['ps', '-p', String(pid)], { timeoutMs: 10_000 })).exitCode === 0 } catch { return true }
}

// The record stays after a crash, so a record alone does not say that the other process is still there
async function isRunElsewhere($: EngineInterface, others: readonly number[]): Promise<boolean> {
  for (const pid of others) if (await isProcessUp($, pid)) return true
  return false
}

// What the file says about this process
function recordStart(file: SessionFile, live: LiveRecord, now: number): void {
  file.alive = true
  file.startedAt = now
  file.heartbeatAt = now
  delete file.endedAt
  delete file.endReason
  if (live.pid !== undefined) file.pid = live.pid
  if (live.kind !== undefined) file.kind = live.kind
  // kept after a later terminal resume overwrites kind: a session that ran with --bg has saved options, so later wakes pass no flags
  if (live.kind === 'background' && file.bgSince === undefined) file.bgSince = now
  if (live.name !== undefined) file.name = live.name
}

// A running mark left by a process that stopped in the middle of a job: recorded as an aborted run. Left there, it would
// keep the inbox (instructions, deletions) and the stop button waiting for a turn that never ends.
function closeLostRun(file: SessionFile, now: number): void {
  const lost = file.running
  if (lost === undefined || isRunPending()) return   // pending: this process runs it now (the module was started again)
  const job = file.jobs.find(j => j.id === lost.jobId)
  applyRun(file, { prompt: job?.prompt ?? lost.promptHead, firedAt: lost.firedAt, match: { job } }, { reason: 'aborted', durationMs: 0, answer: '' }, now)
  delete file.running
}

// Called from the module's one session.start hook (register.tsx).
export async function startHeartbeat($: EngineInterface, e: SessionStartInput): Promise<void> {
    const sessionId = await $.session.id()
    const now = await $.clock.now()
    const live = await findLiveRecord($, sessionId)
    const isElsewhere = await isRunElsewhere($, live.others)
    await updateOwnSession($, file => {
      file.cwd = e.cwd
      recordStart(file, live, now)
      if (!isElsewhere) closeLostRun(file, now)
    })
    await touchStamp($)

    // an unfinished 7-day renewal is checked against CronList at start and on every heartbeat
    $.clock.after(CRONLIST_SYNC_DELAY_MS, () => { void syncCronList($).then(() => recoverRenewal($)).catch(() => undefined) })
    $.clock.every(HEARTBEAT_MS, () => {
      void (async () => {
        const at = await $.clock.now()
        let isNew = false
        const own = await updateOwnSession($, file => {
          isNew = file.startedAt === undefined   // the file was broken or deleted and has just been made again
          file.alive = true
          file.heartbeatAt = at
        })
        if (isNew) {
          await syncCronList($)   // before startedAt is there again: it tells jobs.ts that the file is a new one
          const again = await findLiveRecord($, sessionId)
          await updateOwnSession($, file => recordStart(file, again, at))
        }
        // a mark kept at the start because another process ran the job: closed once that one is gone
        if (own.running !== undefined && !isRunPending() && !(await isRunElsewhere($, (await findLiveRecord($, sessionId)).others))) await updateOwnSession($, file => closeLostRun(file, at))
        await recoverRenewal($).catch(() => undefined)
      })()
    })
}

// Called from the module's one session.end hook. 1.5 s budget: one small write, nothing else.
export async function endSession($: EngineInterface, e: SessionEndInput): Promise<void> {
  const now = await $.clock.now()
  await updateOwnSession($, file => {
    file.alive = false
    file.endedAt = now
    file.endReason = e.reason
  })
}
