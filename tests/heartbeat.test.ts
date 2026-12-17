import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import { memoryFs } from './support'

// What a session records in its own file when it starts (hooks/heartbeat.ts)

const NOW = 1_800_000_000_000
const OWN = 'eeee0000-0000-4000-8000-000000000005'
const FILE = `/home/alice/.claude/clock-out/sessions/${OWN}.json`
const LIVE = '/home/alice/.claude/sessions/4242.json'   // Claude Code's live record of this process

function session(on: On, files: Map<string, string>, faultOf?: (op: 'read' | 'write', path: string) => string | undefined): void {
  memoryFs(on, files, faultOf)
  mock.env(on, { HOME: '/home/alice' })
  on('session.id', () => ({ value: OWN }))
  on('session.cwd', () => ({ value: '/home/alice/proj' }))
  on('session.start', (_$, e) => ({ cwd: e.cwd }))   // beneath the plugin: the plugin's own session.start hook runs first
}

test('a session started with --bg records kind and bgSince in its own file; a later terminal start keeps bgSince', async ($, on) => {
  const files = new Map<string, string>()
  files.set(LIVE, JSON.stringify({ pid: 4242, sessionId: OWN, kind: 'bg' }))
  session(on, files)
  on('tool.call', { tool: 'CronList' }, () => ({ result: { jobs: [] } }))
  const clock = mock.clock(on)
  await clock.set(NOW)

  await $.session.start({ cwd: '/home/alice/proj' } as never)
  expect(JSON.parse(files.get(FILE) ?? '{}')).toMatchObject({ kind: 'background', bgSince: NOW })

  files.set(LIVE, JSON.stringify({ pid: 4242, sessionId: OWN, kind: 'interactive' }))
  await clock.set(NOW + 60_000 * 60)
  await $.session.start({ cwd: '/home/alice/proj' } as never)
  expect(JSON.parse(files.get(FILE) ?? '{}')).toMatchObject({ kind: 'interactive', bgSince: NOW })
})

test('an interactive start records no bgSince', async ($, on) => {
  const files = new Map<string, string>()
  files.set(LIVE, JSON.stringify({ pid: 4242, sessionId: OWN, kind: 'interactive' }))
  session(on, files)
  on('tool.call', { tool: 'CronList' }, () => ({ result: { jobs: [] } }))
  await mock.clock(on).set(NOW)

  await $.session.start({ cwd: '/home/alice/proj' } as never)
  expect(JSON.parse(files.get(FILE) ?? '{}').bgSince).toBeUndefined()
})

test('the CronList check 3 s after start records the answer itself (the timer call skips the jobs.ts hook)', async ($, on) => {
  const files = new Map<string, string>()
  files.set(FILE, JSON.stringify({
    version: 1, sessionId: OWN, cwd: '/home/alice/proj', alive: false, dismissed: [], runs: [],
    jobs: [{ id: 'lost0001', cron: '0 9 * * *', prompt: 'morning', recurring: true, createdAt: NOW - 3_600_000 }],
  }))
  session(on, files)
  on('tool.call', { tool: 'CronList' }, () => ({ result: { jobs: [{ id: 'rest0001', cron: '3 21 * * *', prompt: 'nightly sync', recurring: true, humanSchedule: 'Every day at 9:03 PM', nextFireAt: NOW + 3_600_000 }] } }))
  const clock = mock.clock(on)
  await clock.set(NOW)

  await $.session.start({ cwd: '/home/alice/proj' } as never)
  await clock.set(NOW + 3_000)

  const byId = Object.fromEntries(JSON.parse(files.get(FILE) ?? '{}').jobs.map((j: { id: string }) => [j.id, j]))
  expect(byId.rest0001).toMatchObject({ cron: '3 21 * * *', prompt: 'nightly sync', nextFireAt: NOW + 3_600_000, expiresAt: NOW + 3_000 + 7 * 24 * 3_600_000 })
  expect(byId.lost0001.goneAt).toBe(NOW + 3_000)   // not in CronList any more
})

const stored = (files: Map<string, string>) => JSON.parse(files.get(FILE) ?? '{}')
const JOB = { id: 'job00001', cron: '0 9 * * *', prompt: 'morning', recurring: true, createdAt: NOW - 3_600_000, nextFireAt: NOW - 60_000 }
const fileWith = (extra: object) => JSON.stringify({ version: 1, sessionId: OWN, cwd: '/home/alice/proj', alive: true, startedAt: NOW - 1, dismissed: [], runs: [], jobs: [JOB], ...extra })

test('a running mark left by a stopped process is closed at start as an aborted run', async ($, on) => {
  const files = new Map([[FILE, fileWith({ running: { promptHead: 'morning', firedAt: NOW - 60_000, jobId: 'job00001' } })]])
  session(on, files)
  on('tool.call', { tool: 'CronList' }, () => ({ result: { jobs: [] } }))
  await mock.clock(on).set(NOW)
  await $.session.start({ cwd: '/home/alice/proj' } as never)
  expect(stored(files).running).toBeUndefined()
  expect(stored(files).runs).toHaveLength(1)
  expect(stored(files).runs[0]).toMatchObject({ jobId: 'job00001', firedAt: NOW - 60_000, reason: 'aborted' })
})

test('after a scheduled run the next fire time of a recurring job moves on', async ($, on) => {
  const files = new Map([[FILE, fileWith({})]])
  session(on, files)
  on('prompt.submit', (_$, e) => ({ text: e.text }))
  on('turn.complete', () => ({ text: '' }) as never)
  on('tool.call', { tool: 'CronList' }, () => ({ result: { jobs: [{ id: 'job00001', cron: '0 9 * * *', prompt: 'morning', recurring: true, nextFireAt: NOW + 86_400_000 }] } }) as never)
  const clock = mock.clock(on)
  await clock.set(NOW)
  await $.prompt.submit({ text: 'morning', origin: { kind: 'scheduled-trigger' } } as never)
  await $.turn.complete({ reason: 'answer', durationMs: 1, answer: 'ok' } as never)
  await clock.set(NOW + 2_000)
  expect(stored(files).jobs[0].nextFireAt).toBe(NOW + 86_400_000)
})

test('a session file that cannot be read is not replaced by an empty one; one with a BOM is read', async ($, on) => {
  const files = new Map([[FILE, '\uFEFF' + fileWith({})]])
  let isLocked = false
  session(on, files, (op, path) => (isLocked && op === 'read' && path === FILE ? 'EBUSY' : undefined))
  on('tool.call', { tool: 'CronList' }, () => ({ result: { jobs: [{ ...JOB }] } }) as never)
  const clock = mock.clock(on)
  await clock.set(NOW)
  await $.session.start({ cwd: '/home/alice/proj' } as never)
  expect(stored(files).jobs).toHaveLength(1)

  isLocked = true
  for (let i = 1; i <= 8; i++) await clock.set(NOW + 60_000 + i * 100)
  isLocked = false
  expect(stored(files).jobs).toHaveLength(1)
})

test('the same session opened in a second window: a job the first one runs is not closed until that process is gone', async ($, on) => {
  const files = new Map([
    [FILE, fileWith({ running: { promptHead: 'morning', firedAt: NOW - 60_000, jobId: 'job00001' } })],
    [LIVE, JSON.stringify({ pid: 4242, sessionId: OWN, kind: 'bg', startedAt: NOW - 3_600_000 })],
    ['/home/alice/.claude/sessions/5000.json', JSON.stringify({ pid: 5000, sessionId: OWN, kind: 'interactive', startedAt: NOW })],
  ])
  session(on, files)
  on('tool.call', { tool: 'CronList' }, () => ({ result: { jobs: [JOB] } }) as never)
  let isUp = true
  const asked: string[] = []
  on('process.run', (_$, e) => { asked.push(e.argv.join(' ')); return { value: { exitCode: 0, stdout: isUp ? '"claude.exe","4242","Console","1","500 K"' : 'INFO: No tasks', stderr: '' } } as never })
  const clock = mock.clock(on)
  await clock.set(NOW)
  await $.session.start({ cwd: '/home/alice/proj' } as never)
  expect(asked[0]).toContain('PID eq 4242')
  expect(stored(files).running).toBeDefined()
  expect(stored(files).runs).toEqual([])
  isUp = false
  await clock.set(NOW + 61_000)
  expect(stored(files).running).toBeUndefined()
  expect(stored(files).runs[0]).toMatchObject({ jobId: 'job00001', reason: 'aborted' })
})

test('a run that ends while its session file is locked is recorded by the next write', async ($, on) => {
  const files = new Map([[FILE, fileWith({})]])
  let isLocked = false
  session(on, files, (op, path) => (isLocked && op === 'read' && path === FILE ? 'EBUSY' : undefined))
  on('prompt.submit', (_$, e) => ({ text: e.text }))
  on('turn.complete', () => ({ text: '' }) as never)
  on('tool.call', { tool: 'CronList' }, () => ({ result: { jobs: [JOB] } }) as never)
  const clock = mock.clock(on)
  await clock.set(NOW)
  await $.session.start({ cwd: '/home/alice/proj' } as never)
  await $.prompt.submit({ text: 'morning', origin: { kind: 'scheduled-trigger' } } as never)
  expect(stored(files).running).toBeDefined()
  isLocked = true
  const ended = $.turn.complete({ reason: 'answer', durationMs: 1, answer: 'ok' } as never)
  for (let i = 1; i <= 8; i++) await clock.set(NOW + i * 100)
  await ended
  expect(stored(files).running).toBeDefined()
  isLocked = false
  for (let i = 1; i <= 4; i++) await clock.set(NOW + i * 61_000)
  expect(stored(files).running).toBeUndefined()
  expect(stored(files).runs).toHaveLength(1)
  expect(stored(files).runs[0]).toMatchObject({ jobId: 'job00001', reason: 'answer' })
})

test('a session file that was cut off keeps the jobs still readable; one known only from CronList is renewed soon', async ($, on) => {
  const whole = fileWith({ jobs: [{ ...JOB, title: '아침 {점검}', expiresAt: NOW + 2 * 86_400_000 }, { ...JOB, id: 'job00002' }] })
  const files = new Map([[FILE, fileWith({})]])
  session(on, files)
  const deleted: string[] = []
  on('tool.call', { tool: 'CronList' }, () => ({ result: { jobs: [JOB, { ...JOB, id: 'job00002', prompt: 'evening' }] } }) as never)
  on('tool.call', { tool: 'CronDelete' }, (_$, e) => { deleted.push(e.id); return { result: { id: e.id } } })
  on('tool.call', { tool: 'CronCreate' }, () => ({ result: { id: 'new00002', humanSchedule: 'x', recurring: true } }))
  const clock = mock.clock(on)
  await clock.set(NOW)
  await $.session.start({ cwd: '/home/alice/proj' } as never)
  files.set(FILE, whole.slice(0, whole.indexOf('job00002') + 4))
  for (let i = 1; i <= 8; i++) await clock.set(NOW + 60_000 + i * 100)
  const jobs = stored(files).jobs as { id: string; title?: string; expiresAt?: number }[]
  expect(jobs.find(j => j.id === 'job00001')).toMatchObject({ title: '아침 {점검}', expiresAt: NOW + 2 * 86_400_000 })
  expect(jobs.find(j => j.id === 'job00002')?.expiresAt).toBeLessThan(NOW + 86_400_000)
})
