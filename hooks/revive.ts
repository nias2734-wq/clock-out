import type { EngineInterface } from 'claude-code'

import { readAppSettings } from './appSettings'
import type { AppSettingsFile } from './appSettings'
import { backgroundOf } from './appState'
import { buildOverview } from './overview'
import { clockOutPaths, sessionFilePath } from './paths'
import { emptySessionFile, liveJobs } from './schema'
import type { SessionFile } from './schema'
import { readSessionFile, touchStamp } from './sessionFile'

// Wakes a stopped session in the background: `claude --bg --resume <id> "<first message>"`. The resumed session
// restores its jobs from the transcript; the first message asks it to check them and renew what is about to expire.
//
// Rules measured on Claude Code 2.1.3xx:
//   - a session that has run in the background before keeps its saved options; passing flags again starts a COPY
//     under a new id ("started a copy as <id>"), so flags go only on the first background start (bgSince unset);
//   - `claude agents --json --all` does not list a session for a few seconds after `claude stop`, so the file's
//     bgSince is the first source and the listing the second;
//   - a copy that slipped through is stopped at once so the schedule is not registered twice.

const RUN_TIMEOUT_MS = 90_000

export function reviveMessage(file: SessionFile): string {
  const lines = liveJobs(file).map((j, i) => `${i + 1}. cron "${j.cron}" (${j.recurring ? 'recurring' : 'one-shot'}) prompt: ${j.prompt}`)
  return (
    'clock-out woke this session so its scheduled jobs keep firing. Call CronList first. ' +
    'Jobs below that are missing: CronCreate them again with the same cron and prompt. ' +
    'A recurring job that expires within a day: CronDelete it and CronCreate it again. ' +
    'Do nothing else, report in one line, then stop. Keep this session running.\n' +
    lines.join('\n')
  )
}

async function wasBackgroundBefore($: EngineInterface, sessionId: string): Promise<boolean> {
  try {
    const ran = await $.process.run(['claude', 'agents', '--json', '--all'], { timeoutMs: 20_000 })
    if (ran.exitCode !== 0) return false
    const list = JSON.parse(ran.stdout) as { sessionId?: string; kind?: string }[]
    return list.some(s => s.sessionId === sessionId && s.kind === 'background')
  } catch {
    return false
  }
}

// The permission flags of a first background start, as the app passes them (app/shared/revive.ts permissionArgs): bypass only
// when the person chose it in the app. --allowedTools takes every word up to the next flag, so the mode flag comes after it.
export function permissionArgs(permission: AppSettingsFile['permission']): string[] {
  if (permission?.mode === 'bypass') return ['--dangerously-skip-permissions']
  const allowed = permission?.allowedTools ?? []
  return [...(allowed.length > 0 ? ['--allowedTools', allowed.join(',')] : []), '--permission-mode', 'acceptEdits']
}

// The id of a copy claude started instead of the session. It can also come up without being called one: the id reported is then
// not the session's own.
function copyIn(out: string, sessionId: string): string | undefined {
  const started = (/started a copy as (\w+)/.exec(out) ?? /backgrounded · ([0-9A-Za-z_-]+)/.exec(out))?.[1]
  return started !== undefined && !sessionId.startsWith(started) ? started : undefined
}

export async function reviveSession($: EngineInterface, sessionId: string): Promise<string> {
  const overview = await buildOverview($)
  const view = overview.sessions.find(s => s.sessionId === sessionId)
  if (view?.isAlive === true) return `${view.shortId} is already running.`

  const paths = await clockOutPaths($)
  const path = sessionFilePath(paths, sessionId)
  const file = (await readSessionFile($, path)) ?? emptySessionFile(sessionId, view?.cwd ?? '')
  const short = sessionId.slice(0, 8)
  // ran in the background before: woken by clock-out (bgSince), recorded by its own plugin at start (kind), or listed by claude agents
  const wasBg = (await backgroundOf($, sessionId, file)).bgSince !== undefined || file.kind === 'background' || (await wasBackgroundBefore($, sessionId))

  const base = ['claude', '--bg', '--resume', sessionId]
  const flags = wasBg ? [] : permissionArgs((await readAppSettings($))?.permission)   // saved by the first background start; never repeated
  const message = reviveMessage(file)
  const start = (argv: string[]) => $.process.run(argv, { cwd: file.cwd || undefined, timeoutMs: RUN_TIMEOUT_MS })

  let ran
  let copyNote = ''
  try {
    ran = await start([...base, ...flags, message])
    const copy = ran.exitCode === 0 ? copyIn(`${ran.stdout}\n${ran.stderr}`, sessionId) : undefined
    if (copy !== undefined) {
      const stopped = await $.process.run(['claude', 'stop', copy], { timeoutMs: 20_000 }).catch(() => undefined)
      // with the copy still up, waking the session too would run every job twice
      if (stopped?.exitCode !== 0) return `${short}: not woken, a copy ${copy} came up instead and did not stop; stop it with: claude stop ${copy}`
      copyNote = ` (a copy ${copy} was started by the flags and stopped)`
      // the copy came up instead of the session: wake the session itself, without flags
      ran = await start([...base, message])
      const second = ran.exitCode === 0 ? copyIn(`${ran.stdout}\n${ran.stderr}`, sessionId) : undefined
      if (second !== undefined) {
        const again = await $.process.run(['claude', 'stop', second], { timeoutMs: 20_000 }).catch(() => undefined)
        return `${short}: not woken, claude started a copy twice (${copy}, ${second})${again?.exitCode === 0 ? '; both were stopped' : `; stop the second with: claude stop ${second}`}`
      }
    }
  } catch (err) {
    return `${short}: could not start claude (${String(err)})${copyNote}`
  }
  const said = `${ran.stdout}\n${ran.stderr}`
  if (ran.exitCode !== 0) return `${short}: claude --bg --resume failed (exit ${ran.exitCode})${copyNote}: ${said.trim().slice(0, 200)}`

  // bgSince is not written here: the woken session records it in its own file at start (heartbeat.ts), and another
  // session's file is never written while it may be running (its own writes would be lost)
  await touchStamp($)
  return `${short}: woken in the background${copyNote}. It checks its jobs now; attach with: claude attach ${short}`
}

// Resolves a session from a full id or a prefix; undefined when none or ambiguous.
export async function findSessionId($: EngineInterface, idOrPrefix: string): Promise<string | undefined> {
  const overview = await buildOverview($)
  const hits = overview.sessions.filter(s => s.sessionId.startsWith(idOrPrefix))
  return hits.length === 1 ? hits[0]?.sessionId : undefined
}
