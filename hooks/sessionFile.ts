import type { EngineInterface } from 'claude-code'

import { clockOutPaths, sessionFilePath } from './paths'
import { emptySessionFile, SESSION_FILE_VERSION } from './schema'
import type { Job, SessionFile } from './schema'

// missing = no file (or another version's) | broken = not JSON (half written, or cut off) | unreadable = the read failed (locked)
type ReadState = { state: 'ok'; file: SessionFile } | { state: 'broken'; text: string } | { state: 'missing' | 'unreadable' }

async function readState($: EngineInterface, path: string): Promise<ReadState> {
  let text: string
  try {
    if (!(await $.fs.exists(path))) return { state: 'missing' }
    const read = await $.fs.read(path)
    if (typeof read !== 'string') return { state: 'unreadable' }
    text = read
  } catch {
    return { state: 'unreadable' }
  }
  try {
    const parsed = JSON.parse(text.replace(/^\uFEFF/, '')) as Partial<SessionFile>
    if (parsed.version !== SESSION_FILE_VERSION || typeof parsed.sessionId !== 'string') return { state: 'missing' }
    return {
      state: 'ok',
      file: {
        ...emptySessionFile(parsed.sessionId, parsed.cwd ?? ''),
        ...parsed,
        dismissed: parsed.dismissed ?? [],
        jobs: parsed.jobs ?? [],
        runs: parsed.runs ?? [],
      } as SessionFile,
    }
  } catch {
    return { state: 'broken', text }
  }
}

// The jobs that can still be read from a file that was cut off: each is a flat object of its own
export function jobsInBroken(text: string): Job[] {
  return (text.match(/\{(?:[^{}"]|"(?:[^"\\]|\\.)*")*\}/g) ?? []).flatMap(part => {
    try {
      const job = JSON.parse(part) as Partial<Job>
      return typeof job.id === 'string' && typeof job.cron === 'string' && typeof job.prompt === 'string' && typeof job.createdAt === 'number' ? [job as Job] : []
    } catch {
      return []
    }
  })
}

// Reads a session file; undefined when missing or unreadable (a half-written file is treated as missing, never thrown on).
export async function readSessionFile($: EngineInterface, path: string): Promise<SessionFile | undefined> {
  const read = await readState($, path)
  return read.state === 'ok' ? read.file : undefined
}

const REREAD_DELAYS_MS = [50, 200]   // a virus scanner or a half-done write is over within this

// Writes are serialized per path so two hooks of the same session never interleave a read-modify-write.
const queues = new Map<string, Promise<unknown>>()

// Changes that met a locked file, per path: applied before the next change that gets through (the heartbeat at the latest)
const held = new Map<string, ((file: SessionFile) => void)[]>()
const HELD_MAX = 50

export async function updateSessionFile(
  $: EngineInterface,
  path: string,
  init: () => SessionFile,
  mutate: (file: SessionFile) => void,
): Promise<SessionFile> {
  const previous = queues.get(path) ?? Promise.resolve()
  const next = previous.catch(() => undefined).then(async () => {
    let read = await readState($, path)
    for (const ms of REREAD_DELAYS_MS) {
      if (read.state !== 'broken' && read.state !== 'unreadable') break
      await $.clock.sleep(ms)
      read = await readState($, path)
    }
    const file = read.state === 'ok' ? read.file : init()
    const waiting = held.get(path) ?? []
    // still locked: writing now would replace the jobs on disk with an empty file, so the change waits for the next write
    if (read.state === 'unreadable') {
      held.set(path, [...waiting, mutate].slice(-HELD_MAX))
      mutate(file)
      return file
    }
    // a broken file is replaced, with the jobs still readable in it; the next heartbeat fills the rest from CronList (heartbeat.ts)
    if (read.state === 'broken') file.jobs = jobsInBroken(read.text)
    for (const change of [...waiting, mutate]) change(file)
    await $.fs.write(path, JSON.stringify(file, null, 2))
    held.delete(path)
    return file
  })
  queues.set(path, next)
  return next
}

// The calling session's own file: the only file this session writes (except `hide` on a stopped session, see command.ts).
export async function updateOwnSession($: EngineInterface, mutate: (file: SessionFile) => void): Promise<SessionFile> {
  const paths = await clockOutPaths($)
  const sessionId = await $.session.id()
  const cwd = await $.session.cwd()
  const path = sessionFilePath(paths, sessionId)
  return updateSessionFile($, path, () => emptySessionFile(sessionId, cwd), mutate)
}

// Touch the stamp file: the service's FileSystemWatcher and other sessions' overview wake on it.
export async function touchStamp($: EngineInterface): Promise<void> {
  try {
    const paths = await clockOutPaths($)
    const now = await $.clock.now()
    await $.fs.write(paths.stamp, new Date(now).toISOString())
  } catch {
    // never let a stamp failure break the tool call that triggered it
  }
}
