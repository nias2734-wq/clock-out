import { execFile } from 'node:child_process'

import { isCapture } from './capture'
import { log } from './log'

// Whether the process a live record (<config>/sessions/<pid>.json) names is still the one that wrote it. After a crash or a
// power cut the record stays, and Windows gives its pid to another program. The record's procStart is the process's start time
// (FILETIME, UTC), equal to the process's own to the last digit. The name does not tell: a claude.exe replaced by an update
// runs on as claude.exe.old.<n>.

export type ProcRecord = { pid: number; procStart?: string }

const RECHECK_MS = 10 * 60_000
const known = new Map<number, { procStart: string; isSame: boolean; at: number }>()
let asking = false

// "pid start" lines → pid → start
export function parseStarts(out: string): Map<number, string> {
  const starts = new Map<number, string>()
  for (const line of out.split(/\r?\n/)) {
    const m = /^(\d+) (\d+)$/.exec(line.trim())
    if (m !== null) starts.set(Number(m[1]), m[2] as string)
  }
  return starts
}

function startsOf(pids: number[]): Promise<Map<number, string> | undefined> {
  return new Promise(resolve => {
    execFile('powershell.exe', ['-NoProfile', '-Command', `Get-Process -Id ${pids.join(',')} -ErrorAction SilentlyContinue | Where-Object { $_.StartTime } | ForEach-Object { "$($_.Id) $($_.StartTime.ToFileTimeUtc())" }; exit 0`],
      { windowsHide: true, timeout: 20_000 }, (err, stdout) => resolve(err === null ? parseStarts(String(stdout)) : undefined))
  })
}

const canCheck = (r: ProcRecord): boolean => process.platform === 'win32' && !isCapture() && r.procStart !== undefined && /^\d{17,19}$/.test(r.procStart)

// false only when the pid was seen to belong to another process; a record not checked yet counts as its own
export function isOwnProcess(r: ProcRecord): boolean {
  const k = known.get(r.pid)
  return k === undefined || k.procStart !== r.procStart || k.isSame
}

// Checks the records not checked yet (and every one again after 10 minutes), one PowerShell call for all of them
export function checkProcesses(records: readonly ProcRecord[], now = Date.now()): void {
  if (asking) return
  const due = records.filter(r => { const k = known.get(r.pid); return canCheck(r) && (k === undefined || k.procStart !== r.procStart || now - k.at >= RECHECK_MS) })
  if (due.length === 0) return
  asking = true
  void startsOf(due.map(r => r.pid)).then(starts => {
    for (const r of due) {
      // ended meanwhile, its start time may not be read, or the call failed: counts as its own, asked again in 10 minutes
      const start = starts?.get(r.pid) ?? r.procStart
      if (start !== r.procStart) log(`LIVE pid ${r.pid} belongs to another process now: its session record is ignored`)
      known.set(r.pid, { procStart: r.procStart as string, isSame: start === r.procStart, at: now })
    }
  }).finally(() => { asking = false })
}

// Asked right before a process is ended. 'unknown' = could not be told: do not end it
export async function ownerOf(r: ProcRecord): Promise<'same' | 'other' | 'unknown'> {
  if (!canCheck(r)) return 'same'   // no start time to compare (another OS, an older Claude Code): as before
  const start = (await startsOf([r.pid]))?.get(r.pid)
  if (start === undefined) return 'unknown'
  const isSame = start === r.procStart
  known.set(r.pid, { procStart: r.procStart as string, isSame, at: Date.now() })   // the session list leaves a reused pid out from now on
  return isSame ? 'same' : 'other'
}
