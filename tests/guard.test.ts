import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import { ruleMatches } from '../hooks/guard'
import { memoryFs } from './support'

// 차단 목록(hooks/guard.ts): 예약 실행 턴에서만 막고, git push 는 원격 세션이 켜져 있으면 승인을 묻는다

const OWN = 'bbbb0000-0000-4000-8000-0000000000bb'
const REMOTE = 'aaaa0000-0000-4000-8000-0000000000aa'
const ROOT = '/home/alice/.claude/clock-out'
const BLOCK = ['Bash(git push*)', 'Bash(rm -rf*)', 'Bash(npm publish:*)']

async function setup(on: On, remote: boolean, faultOf?: (op: 'read' | 'write', path: string) => string | undefined): Promise<Map<string, string>> {
  const files = memoryFs(on, new Map(), faultOf)
  await mock.clock(on).set(1_800_000_000_000)
  mock.env(on, { HOME: '/home/alice' })
  on('session.id', () => ({ value: OWN }))
  on('session.cwd', () => ({ value: '/home/alice/tools' }))
  files.set(`${ROOT}/app-settings.json`, JSON.stringify({ language: 'ko', permission: { disallowedTools: BLOCK }, remote: { enabled: remote } }))
  if (remote) files.set(`${ROOT}/remote.json`, JSON.stringify({ sessionId: REMOTE }))
  on('prompt.submit', (_$, e) => ({ text: e.text }))
  on('turn.complete', () => ({ text: '' }) as never)
  on('tool.call', { tool: ['Bash', /^PowerShell$/] }, () => ({ result: { stdout: 'ran' } }) as never)   // beneath the plugin: the command ran
  return files
}

type Answer = { result?: unknown; deny?: string }
const bash = async ($: { tool: { call: unknown } }, command: string, tool = 'Bash'): Promise<Answer> =>
  ($.tool.call as (i: Record<string, unknown>) => Promise<Answer>)({ tool, command })
const inboxOf = (files: Map<string, string>) => [...files.keys()].filter(k => k.startsWith(`${ROOT}/inbox/${REMOTE}/`)).map(k => String(JSON.parse(files.get(k) ?? '{}').text))

test('ruleMatches: prefix glob, settings-style :*, every part of a chained command, Bash rules for PowerShell too', async () => {
  expect(ruleMatches('Bash(git push*)', 'git push origin main')).toBe(true)
  expect(ruleMatches('Bash(git push*)', 'cd repo && git push')).toBe(true)
  expect(ruleMatches('Bash(git push*)', 'git pull')).toBe(false)
  expect(ruleMatches('Bash(npm publish:*)', 'npm publish --tag next')).toBe(true)
  expect(ruleMatches('Read', 'git push')).toBe(false)
})

test('a command typed by the user is not blocked, even one on the block list', async ($, on) => {
  await setup(on, false)
  await $.prompt.submit({ text: '지금 push 해줘', origin: { kind: 'user' } } as never)
  expect((await bash($, 'git push')).deny).toBeUndefined()
})

test('during a scheduled run a blocked command is refused, and allowed again after the run ends', async ($, on) => {
  await setup(on, false)
  await $.prompt.submit({ text: 'nightly', origin: { kind: 'scheduled-trigger' } } as never)
  expect((await bash($, 'rm -rf build')).deny).toContain('차단 목록: Bash(rm -rf*)')
  expect((await bash($, 'rm -rf build', 'PowerShell')).deny).toBeDefined()
  expect((await bash($, 'npm test')).deny).toBeUndefined()
  await $.turn.complete({ reason: 'answer', durationMs: 1, answer: 'done' } as never)
  expect((await bash($, 'rm -rf build')).deny).toBeUndefined()
})

test('git push in a scheduled run: refused; asks the remote jobs session only when remote is on', async ($, on) => {
  const files = await setup(on, true)
  await $.prompt.submit({ text: 'nightly', origin: { kind: 'scheduled-trigger' } } as never)
  const answer = await bash($, 'git push origin main')
  expect(answer.deny).toContain('승인을 요청했습니다')
  const inbox = inboxOf(files)
  expect(inbox).toHaveLength(1)
  expect(inbox[0]).toContain('승인 요청 · tools · bbbb0000')
  expect(inbox[0]).toContain('git push origin main')
})

test('git push in a scheduled run with remote off: refused, nothing sent', async ($, on) => {
  const files = await setup(on, false)
  await $.prompt.submit({ text: 'nightly', origin: { kind: 'scheduled-trigger' } } as never)
  expect((await bash($, 'git push')).deny).toContain('차단 목록: Bash(git push*)')
  expect(inboxOf(files)).toHaveLength(0)
})

test('ruleMatches: the same command written another way', async () => {
  const push = ['git -C C:/x push origin main', 'git  push', 'GIT_SSH_COMMAND="ssh -i k" git push', 'git -c a=b push', '(git push)', 'git.exe push', '"C:\\Program Files\\Git\\cmd\\git.exe" push', 'echo $(git push)', 'bash -c "cd a && git push"', 'sleep 1 & git push', 'sudo git --no-pager push']
  for (const c of push) expect([c, ruleMatches('Bash(git push*)', c)]).toEqual([c, true])
  for (const c of ['rm -fr a', 'rm -r -f a', 'rm --recursive --force a', 'Remove-Item -Recurse -Force a', 'Remove-Item a -Force -Recurse']) expect([c, ruleMatches('Bash(rm -rf*)', c)]).toEqual([c, true])
  expect(ruleMatches('Bash(git reset --hard*)', 'git reset HEAD~1 --hard')).toBe(true)
  for (const c of ['git -C push status', 'git stash push', 'git log --grep push', 'rm -f a', 'rm a.txt', 'Remove-Item a -Force', 'git reset --soft HEAD~1']) {
    for (const r of ['Bash(git push*)', 'Bash(rm -rf*)', 'Bash(git reset --hard*)']) expect([c, r, ruleMatches(r, c)]).toEqual([c, r, false])
  }
})

test('something the user types while a scheduled run is going does not lift the block list', async ($, on) => {
  await setup(on, false)
  await $.prompt.submit({ text: 'nightly', origin: { kind: 'scheduled-trigger' } } as never)
  await $.prompt.submit({ text: '진행 상황 알려줘', origin: { kind: 'user' } } as never)
  expect((await bash($, 'git push')).deny).toBeDefined()
  await $.turn.complete({ reason: 'answer', durationMs: 1, answer: 'done' } as never)
  await $.prompt.submit({ text: '이제 push 해', origin: { kind: 'user' } } as never)
  expect((await bash($, 'git push')).deny).toBeUndefined()
})

test('git push stays refused when the approval request cannot be written', async ($, on) => {
  await setup(on, true, (op, path) => (op === 'write' && path.includes('/inbox/') ? 'disk full' : undefined))
  await $.prompt.submit({ text: 'nightly', origin: { kind: 'scheduled-trigger' } } as never)
  expect((await bash($, 'git push')).deny).toContain('차단 목록: Bash(git push*)')
})

test('ruleMatches: a command inside a shell keyword, a wrapper, a block or a continued line', async () => {
  const push = [
    'if npm test; then git push; fi', 'for r in a b; do git push $r; done', 'timeout 60 git push', 'timeout -k 5 60 git push origin main', 'sudo -u me git push',
    'echo origin | xargs git push', 'echo origin | xargs -n 1 git push', 'env -i A=1 git push', 'nohup git push &', 'git \\\n  push', 'if ($ok) { git push }', 'git `\n push', 'nice -n 5 bash -c "git push"',
  ]
  for (const c of push) expect([c, ruleMatches('Bash(git push*)', c)]).toEqual([c, true])
  for (const c of ['for d in a b; do rm -rf $d; done', 'find . -name x -exec rm -rf {} +', 'ls | xargs rm -fr', 'Get-ChildItem | ForEach-Object { Remove-Item $_ -Recurse -Force }']) expect([c, ruleMatches('Bash(rm -rf*)', c)]).toEqual([c, true])
  for (const c of ['npm --workspace app publish', 'npm --silent publish', 'timeout 60 npm publish']) expect([c, ruleMatches('Bash(npm publish*)', c)]).toEqual([c, true])
  for (const c of ['timeout 60 git status', 'if true; then git pull; fi', 'npm --silent run build', 'find . -name push', 'find . -exec grep push {} +', 'xargs -n 1 git log']) {
    for (const r of ['Bash(git push*)', 'Bash(rm -rf*)', 'Bash(npm publish*)']) expect([c, r, ruleMatches(r, c)]).toEqual([c, r, false])
  }
})

test('a block list that cannot be read: refused when it was never read, else the last one read applies', async ($, on) => {
  let isLocked = false
  const files = await setup(on, false, (op, path) => (isLocked && op === 'read' && path.endsWith('/app-settings.json') ? 'EBUSY' : undefined))
  await $.prompt.submit({ text: 'nightly', origin: { kind: 'scheduled-trigger' } } as never)
  files.set(`${ROOT}/app-settings.json`, '{"permission":{"disallowedTools":["Bash(git pu')
  expect((await bash($, 'git push')).deny).toContain('확인하지 못해')
  files.set(`${ROOT}/app-settings.json`, JSON.stringify({ permission: { disallowedTools: BLOCK } }))
  expect((await bash($, 'git status')).deny).toBeUndefined()
  isLocked = true
  expect((await bash($, 'git push')).deny).toContain('Bash(git push*)')
  expect((await bash($, 'git status')).deny).toBeUndefined()
})
